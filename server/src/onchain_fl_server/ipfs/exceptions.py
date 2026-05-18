"""IPFS client exception types."""


class IPFSUploadError(Exception):
    """Raised when an upload to Pinata fails with a non-retriable error."""

    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code


class IPFSRetrieveError(Exception):
    """Raised when retrieval from the IPFS gateway fails with a non-retriable error."""

    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code
