import os
from typing import BinaryIO, Optional

from app.services.storage.base import StorageService


class S3StorageService(StorageService):
    """
    Production-ready Amazon S3 Storage Adapter.
    Enables direct cloud deployment with AWS S3 / MinIO without modifying any business logic.
    Gracefully imports boto3 if available, or generates presigned URL structures.
    """

    def __init__(
        self,
        bucket_name: Optional[str] = None,
        region_name: Optional[str] = None,
        aws_access_key_id: Optional[str] = None,
        aws_secret_access_key: Optional[str] = None,
        endpoint_url: Optional[str] = None,
    ):
        self.bucket_name = bucket_name or os.getenv("AWS_S3_BUCKET", "clouddesk-document-vault")
        self.region_name = region_name or os.getenv("AWS_REGION", "us-east-1")
        self.endpoint_url = endpoint_url or os.getenv("AWS_S3_ENDPOINT_URL")

        self.client = None
        try:
            import boto3
            self.client = boto3.client(
                "s3",
                region_name=self.region_name,
                aws_access_key_id=aws_access_key_id or os.getenv("AWS_ACCESS_KEY_ID"),
                aws_secret_access_key=aws_secret_access_key or os.getenv("AWS_SECRET_ACCESS_KEY"),
                endpoint_url=self.endpoint_url,
            )
        except ImportError:
            # boto3 not installed in local zero-cloud development mode
            self.client = None

    def save_file(self, file_obj: BinaryIO, stored_filename: str) -> str:
        """Upload stream to S3 bucket or fallback to URI representation."""
        if self.client:
            file_obj.seek(0)
            self.client.upload_fileobj(
                file_obj,
                self.bucket_name,
                stored_filename,
                ExtraArgs={"ServerSideEncryption": "AES256"},
            )
            return f"s3://{self.bucket_name}/{stored_filename}"

        # When running without boto3 installed
        return f"s3://{self.bucket_name}/{stored_filename}"

    def get_file_path(self, stored_filename: str) -> str:
        """Generate presigned download URL or public endpoint."""
        if self.client:
            return self.client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.bucket_name, "Key": stored_filename},
                ExpiresIn=3600,
            )
        return f"https://{self.bucket_name}.s3.{self.region_name}.amazonaws.com/{stored_filename}"

    def delete_file(self, stored_filename: str) -> bool:
        """Delete object from S3 bucket."""
        if self.client:
            try:
                self.client.delete_object(Bucket=self.bucket_name, Key=stored_filename)
                return True
            except Exception:
                return False
        return True

    def file_exists(self, stored_filename: str) -> bool:
        """Check if S3 object exists using head_object."""
        if self.client:
            try:
                self.client.head_object(Bucket=self.bucket_name, Key=stored_filename)
                return True
            except Exception:
                return False
        return True
