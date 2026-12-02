from contextlib import asynccontextmanager
from typing import Annotated
from uuid import uuid4

from fastapi import FastAPI, Header, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db, initialize_database
from app.models import Device
from app.schemas import DeviceCreate, DeviceResponse


DEFAULT_PAGE_SIZE = 20


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_database()
    yield


app = FastAPI(title="NetPulse API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_request_id(request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid4()))
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


@app.get("/devices", response_model=list[DeviceResponse])
def list_devices(
    status: str | None = None,
    device_type: str | None = None,
    search: str | None = None,
    limit: Annotated[int | None, Query(ge=1, le=100)] = None,
    offset: Annotated[int, Query(ge=0)] = 0,
    db: Session = Depends(get_db),
):
    statement = select(Device)
    if status:
        statement = statement.where(Device.status == status)
    if device_type:
        statement = statement.where(Device.device_type == device_type)
    if search:
        statement = statement.where(Device.name.ilike(f"%{search}%"))

    statement = statement.order_by(Device.device_id)
    if limit is None:
        if offset:
            limit = DEFAULT_PAGE_SIZE
        else:
            limit = None
    if limit is not None:
        statement = statement.limit(limit)
    if offset:
        statement = statement.offset(offset)
    return list(db.scalars(statement).all())


@app.post("/devices", response_model=DeviceResponse, status_code=201)
def create_device(payload: DeviceCreate, db: Session = Depends(get_db)):
    device = Device(
        name=payload.name,
        device_type=payload.device_type,
        ip_address=payload.ip_address,
        status=payload.status,
    )
    db.add(device)
    db.commit()
    db.refresh(device)
    return device
