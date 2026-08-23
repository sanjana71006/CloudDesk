from abc import ABC, abstractmethod
from typing import BinaryIO


class StorageService(ABC):
    """Abstract storage service interface supporting local filesystem and cloud providers like S3."""

    @abstractmethod
    def save_file(self, file_obj: BinaryIO, stored_filename: str) -> str:
        """Save file content and return the file path or URI."""
        pass

    @abstractmethod
    def get_file_path(self, stored_filename: str) -> str:
        """Get absolute path to local file for serving or reading."""
        pass

    @abstractmethod
    def delete_file(self, stored_filename: str) -> bool:
        """Delete stored file."""
        pass

    @abstractmethod
    def file_exists(self, stored_filename: str) -> bool:
        """Check if file exists in storage."""
        pass
