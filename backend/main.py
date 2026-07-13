from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
import os
import secrets
import hashlib
from dotenv import load_dotenv
from tasks import send_otp_via_smtp
from db import db
from auth import create_access_token, verify_token
from datetime import datetime

load_dotenv()
app = FastAPI(title='Auth Backend (OTP-first, create on verify)')

from ml_engine.router import router as ml_router
app.include_router(ml_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.getenv('FRONTEND_ORIGIN', 'http://localhost:5173'),
        'http://localhost:5174'
    ],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*']
)

from redis_client import redis_client as redis

OTP_EXP_SECONDS = 300

class SignupModel(BaseModel):
    username: str
    name: str
    email: EmailStr
    password: str

class OTPVerifyModel(BaseModel):
    username: str
    otp: str

class ResendOtpModel(BaseModel):
    username: str

class LoginModel(BaseModel):
    username: str
    password: str


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode('utf-8')).hexdigest()


def verify_password(plain: str, hashed: str) -> bool:
    return hash_password(plain) == hashed


@app.post('/api/signup')
async def signup(payload: SignupModel):
    temp_key = f"tempsignup:{payload.username}"
    exists = await db['users'].find_one({'$or': [{'username': payload.username}, {'email': payload.email}]})
    if exists:
        raise HTTPException(status_code=400, detail='email or username already exists')

    await redis.hset(temp_key, mapping={
        'username': payload.username,
        'name': payload.name,
        'email': payload.email,
        'password': payload.password
    })
    await redis.expire(temp_key, OTP_EXP_SECONDS)

    otp = ''.join(str(secrets.randbelow(10)) for _ in range(6))
    await redis.setex(f'otp:{payload.username}', OTP_EXP_SECONDS, otp)

    try:
        send_otp_via_smtp(payload.email, otp, f'Confirm your account, {payload.name}')
    except Exception as exc:
        await redis.delete(temp_key)
        await redis.delete(f'otp:{payload.username}')
        raise HTTPException(status_code=500, detail=f'failed to send otp: {exc}')

    return {'ok': True, 'msg': 'otp sent'}


@app.post('/api/resend-otp')
async def resend_otp(payload: ResendOtpModel):
    temp_key = f"tempsignup:{payload.username}"
    temp = await redis.hgetall(temp_key)
    if not temp:
        raise HTTPException(status_code=400, detail='signup data expired or not found')

    otp = ''.join(str(secrets.randbelow(10)) for _ in range(6))
    await redis.setex(f'otp:{payload.username}', OTP_EXP_SECONDS, otp)

    try:
        send_otp_via_smtp(temp['email'], otp, f'Confirm your account, {temp["name"]}')
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f'failed to resend otp: {exc}')

    return {'ok': True, 'msg': 'otp resent'}


@app.post('/api/verify-otp')
async def verify_otp(payload: OTPVerifyModel):
    stored = await redis.get(f'otp:{payload.username}')
    if not stored:
        raise HTTPException(status_code=400, detail='otp expired or not found')
    if stored != payload.otp:
        raise HTTPException(status_code=400, detail='invalid otp')

    temp_key = f"tempsignup:{payload.username}"
    temp = await redis.hgetall(temp_key)
    if not temp:
        raise HTTPException(status_code=400, detail='signup data expired or not found')

    hashed = hash_password(temp['password'])
    user_doc = {
        'username': temp['username'],
        'name': temp['name'],
        'email': temp['email'],
        'hashed_password': hashed,
        'created_at': datetime.utcnow().isoformat()
    }
    await db['users'].insert_one(user_doc)

    await redis.hset(f"user:{temp['username']}", mapping={
        'username': temp['username'],
        'name': temp['name'],
        'email': temp['email']
    })

    await redis.delete(temp_key)
    await redis.delete(f'otp:{payload.username}')

    return {'ok': True, 'msg': 'user created'}


@app.post('/api/login')
async def login(payload: LoginModel):
    user = await db['users'].find_one({
        '$or': [
            {'username': payload.username},
            {'email': payload.username}
        ]
    })

    if not user:
        raise HTTPException(status_code=401, detail='user not found')

    token = create_access_token({
        'username': user['username'],
        'email': user['email']
    })

    return {'ok': True, 'token': token}


@app.get('/api/me')
async def me(token: str):
    payload = verify_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail='invalid token')
    user = await db['users'].find_one({'username': payload.get('username')})
    if not user:
        raise HTTPException(status_code=404, detail='user not found')
    rcopy = await redis.hgetall(f"user:{user['username']}")
    return {'username': user['username'], 'email': user['email'], 'name': user['name'], 'redis_copy': rcopy}


@app.post('/api/logout')
async def logout():
    return {'ok': True, 'msg': 'logged out'}
