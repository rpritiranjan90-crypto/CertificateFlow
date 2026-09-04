"""Pytest Configuration & Fixtures."""
import pytest
from app.core.config import settings

@pytest.fixture(autouse=True)
def setup_test_environment():
    """Sets testing flag for all tests."""
    original_testing = settings.TESTING
    settings.TESTING = True
    yield
    settings.TESTING = original_testing
