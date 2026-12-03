import datetime
import importlib.util
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import Mock, patch


class BackupTests(unittest.TestCase):
    def test_pg_dump_credentials_use_environment_never_arguments(self):
        s3 = Mock()
        s3.head_object.return_value = {"ContentLength": 2048}
        s3.get_paginator.return_value.paginate.return_value = [{"Contents": []}]
        boto = types.SimpleNamespace(client=lambda *a, **kw: s3)
        spec = importlib.util.spec_from_file_location("backup_under_test", Path(__file__).resolve().parents[2] / "backup/backup.py")
        module = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, {"boto3": boto}):
            spec.loader.exec_module(module)
        class Clock:
            @staticmethod
            def now(tz):
                return datetime.datetime(2026, 12, 3, tzinfo=tz)
        module.dt = types.SimpleNamespace(datetime=Clock, date=datetime.date, timezone=datetime.timezone)
        def dump(argv, **kwargs):
            self.assertNotIn("--dbname", argv)
            self.assertFalse(any("test-only-pass" in str(v) for v in argv))
            self.assertEqual(kwargs["env"]["PGPASSWORD"], "test-only-pass")
            self.assertEqual(kwargs["env"]["PGSSLMODE"], "require")
            Path(argv[argv.index("--file") + 1]).write_bytes(b"x" * 2048)
        env = {"DATABASE_URL": "postgresql://user:test-only-pass@db:5432/test?sslmode=require",
               "AWS_ACCESS_KEY_ID": "test-only", "AWS_SECRET_ACCESS_KEY": "test-only",
               "AWS_ENDPOINT_URL": "https://example.invalid", "AWS_S3_BUCKET": "test-only"}
        with patch.dict(module.os.environ, env), patch.object(module.subprocess, "run", side_effect=dump):
            module.main()
        s3.upload_file.assert_called_once()
