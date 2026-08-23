from app.core.config import settings
from app.services.storage.base import StorageService
from app.services.storage.local import LocalStorageService
from app.services.storage.s3_storage import S3StorageService


def get_storage_service() -> StorageService:
    """
    Factory function providing the configured storage service implementation.
    - Default: LocalStorageService (zero external cloud requirement)
    - AWS Cloud: S3StorageService (set STORAGE_BACKEND=s3 in environment)
    """
    if settings.STORAGE_BACKEND.lower() == "s3":
        return S3StorageService()
    return LocalStorageService(base_dir=settings.UPLOAD_DIR)


__all__ = ["StorageService", "LocalStorageService", "S3StorageService", "get_storage_service"]
