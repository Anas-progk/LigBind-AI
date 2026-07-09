import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
import redis.asyncio as aioredis
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017')
REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')

async def verify():
    print("Connecting to DBs...")
    mongo_client = AsyncIOMotorClient(MONGO_URI)
    db = mongo_client['auth_db']
    redis = aioredis.from_url(REDIS_URL, decode_responses=True)

    print("Checking for recent predictions in MongoDB...")
    # Find the most recent prediction
    cursor = db['predictions'].find().sort('timestamp', -1).limit(1)
    async for doc in cursor:
        print(f"✅ Found MongoDB document: {doc.get('smiles')} at {doc.get('timestamp')}")
        print(f"   LogP: {doc.get('logp')}, pIC50: {doc.get('pic50')}")
        
        # Check Redis
        smiles = doc.get('smiles')
        print(f"Checking Redis for key: prediction:{smiles}")
        cached = await redis.get(f"prediction:{smiles}")
        if cached:
            print(f"✅ Found Redis cache: {cached[:100]}...")
        else:
            print("❌ Redis cache NOT found.")

    print("Verification complete.")
    await redis.close()

if __name__ == "__main__":
    asyncio.run(verify())
