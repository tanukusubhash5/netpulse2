from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, IPvAnyAddress, field_validator


DeviceStatus = Literal["online", "offline"]
DeviceType = Literal["router", "switch", "server"]


class DeviceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    device_type: DeviceType
    ip_address: IPvAnyAddress
    status: DeviceStatus = "offline"

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Device name is required")
        return value


class DeviceResponse(BaseModel):
    device_id: str
    name: str
    device_type: str
    ip_address: str
    status: DeviceStatus

    model_config = ConfigDict(from_attributes=True)
