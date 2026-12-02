from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


DeviceStatus = Literal["online", "offline"]


class DeviceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    device_type: str = Field(min_length=1, max_length=40)
    ip_address: str = Field(min_length=1, max_length=45)
    status: DeviceStatus = "offline"


class DeviceResponse(BaseModel):
    device_id: str
    name: str
    device_type: str
    ip_address: str
    status: DeviceStatus

    model_config = ConfigDict(from_attributes=True)
