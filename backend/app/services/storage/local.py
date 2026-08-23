import os
import shutil
from typing import BinaryIO

from app.core.config import settings
from app.services.storage.base import StorageService


class LocalStorageService(StorageService):
    def __init__(self, base_dir: str = settings.UPLOAD_DIR):
        self.base_dir = os.path.abspath(base_dir)
        os.makedirs(self.base_dir, exist_ok=True)

    def _resolve_safe_path(self, stored_filename: str) -> str:
        """Resolve path and guard against directory traversal attacks."""
        clean_filename = os.path.basename(stored_filename)
        resolved_path = os.path.abspath(os.path.join(self.base_dir, clean_filename))

        # Verify the resolved path starts with the base upload directory
        if not resolved_path.startswith(self.base_dir):
            raise ValueError(f"Path traversal detected for filename: {stored_filename}")
        return resolved_path

    def save_file(self, file_obj: BinaryIO, stored_filename: str) -> str:
        safe_path = self._resolve_safe_path(stored_filename)
        file_obj.seek(0)
        with open(safe_path, "wb") as buffer:
            shutil.copyfileobj(file_obj, buffer)
        return safe_path

    def get_file_path(self, stored_filename: str) -> str:
        return self._resolve_safe_path(stored_filename)

    def delete_file(self, stored_filename: str) -> bool:
        try:
            safe_path = self._resolve_safe_path(stored_filename)
            if os.path.exists(safe_path):
                os.remove(safe_path)
                return True
            return False
        except Exception:
            return False

    def file_exists(self, stored_filename: str) -> bool:
        try:
            safe_path = self._resolve_safe_path(stored_filename)
            return os.path.isfile(safe_path)
        except Exception:
            return False
