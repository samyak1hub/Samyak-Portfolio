FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m portfolio && mkdir /data && chown portfolio /data
COPY app.py portfolio_assistant.py security_controls.py ./
COPY docs docs
COPY public public
COPY private private
USER portfolio
ENV PORTFOLIO_DB=/data/messages.db
EXPOSE 8000
CMD ["sh","-c","uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"]
