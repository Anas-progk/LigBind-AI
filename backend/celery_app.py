from celery import Celery
import os
from dotenv import load_dotenv

load_dotenv()

broker = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/1")
backend = os.getenv("CELERY_RESULT_BACKEND", broker)

celery_app = Celery("worker", broker=broker, backend=backend)

# Auto discover tasks
celery_app.autodiscover_tasks(["tasks"])
