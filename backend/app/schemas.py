"""Input rules, matching src/lib/forms.ts."""
import re
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, model_validator

_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def mobile(value: str) -> str:
    v = re.sub(r"[\s\-()]", "", value.translate(_DIGITS))
    v = re.sub(r"^(\+98|0098|98)", "0", v)
    if not re.fullmatch(r"09\d{9}", v):
        raise ValueError("invalid mobile")
    return v


def email(value: str) -> str:
    v = value.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
        raise ValueError("invalid email")
    return v


Mobile = Annotated[str, AfterValidator(mobile)]
Email = Annotated[str, Field(max_length=120), AfterValidator(email)]
Name = Annotated[str, Field(min_length=3, max_length=80)]
Pick = Annotated[str, Field(min_length=1, max_length=40)]


class Base(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)


class Register(Base):
    email: Email
    password: str = Field(min_length=8, max_length=128)
    full_name: Name
    phone: Mobile | None = None


class Login(Base):
    email: Email
    password: str = Field(max_length=128)


class Item(Base):
    slug: str = Field(pattern=r"^[a-z0-9-]{1,80}$")
    qty: int = Field(ge=1, le=5)


class Purchase(Base):
    id: UUID
    full_name: Name
    phone: Mobile
    city: str = Field(min_length=2, max_length=40)
    note: str = Field("", max_length=1000)
    trap: str = Field("", max_length=200)
    items: list[Item] = Field(min_length=1, max_length=20)


class Contact(Base):
    id: UUID
    full_name: Name
    contact: str = Field(min_length=5, max_length=120)
    message: str = Field(min_length=10, max_length=3000)
    trap: str = Field("", max_length=200)


class ListingMessage(Base):
    id: UUID
    full_name: Name
    phone: Mobile
    message: str = Field(min_length=10, max_length=1500)
    trap: str = Field("", max_length=200)


class Listing(Base):
    brand_id: Pick
    model: str = Field(min_length=1, max_length=80)
    calendar: Literal["jalali", "gregorian"]
    year: int
    price: int = Field(ge=10_000_000, le=10**13)
    mileage: int = Field(ge=0, le=2_000_000)
    fuel_type: Pick
    transmission: Pick
    body_type: Pick
    condition: Pick
    color: str = Field("", max_length=30)
    city: Pick
    description: str = Field(min_length=20, max_length=3000)
    photos: list[str] = Field(default_factory=list, max_length=10)

    @model_validator(mode="after")
    def year_matches_calendar(self):
        low, high = (1340, 1410) if self.calendar == "jalali" else (1960, 2032)
        if not low <= self.year <= high:
            raise ValueError("year")
        return self


class Review(Base):
    status: Literal["active", "rejected"]
    reason: str | None = Field(None, max_length=500)


class RequestStatus(Base):
    status: Literal["new", "contacted", "closed"]
