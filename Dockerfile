FROM python:3.12-slim
WORKDIR /app
COPY requirements.lock .
RUN pip install --require-hashes --no-cache-dir -r requirements.lock && useradd -m portfolio && mkdir /data && chown portfolio /data
COPY admin_auth.py app.py portfolio_assistant.py security_controls.py ./
COPY docs docs
COPY public public
COPY private private
USER portfolio
ENV PORTFOLIO_DB=/data/messages.db
EXPOSE 8000
CMD ["sh","-c","umask 077 && exec uvicorn app:app --no-server-header --no-access-log --host 0.0.0.0 --port ${PORT:-8000}"]
