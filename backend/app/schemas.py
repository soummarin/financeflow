from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

# Token 
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# User 
class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    class Config:
        from_attributes = True

# Category 
class CategoryBase(BaseModel):
    name: str
    type: str

class CategoryCreate(CategoryBase):
    pass

class Category(CategoryBase):
    id: int
    owner_id: int
    class Config:
        from_attributes = True

# Transaction 
class TransactionBase(BaseModel):
    amount: float
    type: str
    notes: Optional[str] = None
    date: Optional[datetime] = None
    category_id: int

class TransactionCreate(TransactionBase):
    pass

class Transaction(TransactionBase):
    id: int
    owner_id: int
    cluster: Optional[int] = None
    
    class Config:
        from_attributes = True
