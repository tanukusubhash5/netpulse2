from fastapi.testclient import TestClient
import pytest

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import Device


@pytest.fixture(autouse=True)
def clean_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


def seed(client, count=3):
    for index in range(count):
        response = client.post(
            "/devices",
            json={
                "name": f"Device-{index}",
                "device_type": "router" if index == 0 else "switch",
                "ip_address": f"10.0.0.{index + 1}",
                "status": "online" if index != 1 else "offline",
            },
        )
        assert response.status_code == 201


def test_list_sort_filter_search_and_pagination(client):
    seed(client)
    response = client.get("/devices")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 3
    assert [item["device_id"] for item in data] == sorted(
        item["device_id"] for item in data
    )
    assert len(client.get("/devices?status=offline").json()) == 1
    assert len(client.get("/devices?device_type=router").json()) == 1
    assert len(client.get("/devices?search=Device-2").json()) == 1
    assert len(client.get("/devices?limit=2&offset=1").json()) == 2


def test_search_by_ip_and_combined_filters(client):
    seed(client)
    assert len(client.get("/devices?search=10.0.0.2").json()) == 1
    assert len(
        client.get("/devices?status=offline&device_type=switch").json()
    ) == 1
    assert client.get("/devices?search=NoSuchDevice").json() == []


def test_duplicate_device_returns_conflict(client):
    seed(client, 1)
    response = client.post(
        "/devices",
        json={
            "name": "Device-0",
            "device_type": "router",
            "ip_address": "10.0.0.99",
            "status": "online",
        },
    )
    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]


def test_invalid_ip_and_device_type(client):
    assert client.post(
        "/devices",
        json={
            "name": "Bad-IP",
            "device_type": "router",
            "ip_address": "not-an-ip",
            "status": "online",
        },
    ).status_code == 422
    assert client.post(
        "/devices",
        json={
            "name": "Bad-Type",
            "device_type": "printer",
            "ip_address": "10.0.0.20",
            "status": "online",
        },
    ).status_code == 422


@pytest.mark.parametrize("query", ["limit=0", "limit=101", "offset=-1"])
def test_invalid_pagination(client, query):
    response = client.get(f"/devices?{query}")
    assert response.status_code == 422
