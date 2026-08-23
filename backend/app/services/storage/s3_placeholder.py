from typing import BinaryIO

from app.services.storage.base import StorageService


class S3StorageService(StorageService):
    """
    S3 Storage Service Implementation Template.
    Enables zero-refactoring cloud storage integration by satisfying the StorageService interface.
    """

    def __init__(self, bucket_name: str = "clouddesk-documents", region: str = "us-east-1"):
        self.bucket_name = bucket_name
        self.region = region

    def save_file(self, file_obj: BinaryIO, stored_filename: str) -> str:
        # Template for boto3 client upload
        # s3_client.upload_fileobj(file_obj, self.bucket_name, stored_filename)
        return f"s3://{self.bucket_name}/{stored_filename}"

    def get_file_path(self, stored_filename: str) -> str:
        # Returns presigned URL or cached local temp download
        return f"https://{self.bucket_name}.s3.{self.region}.amazonaws.com/{stored_filename}"

    def delete_file(self, stored_filename: str) -> bool:
        # s3_client.delete_object(Bucket=self.bucket_name, Key=stored_filename)
        return True

    def file_exists(self, stored_filename: str) -> bool:
        return True
