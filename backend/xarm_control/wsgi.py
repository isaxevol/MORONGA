"""WSGI config for xarm_control project."""

import os
from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "xarm_control.settings")
application = get_wsgi_application()
