FROM python:3.12-slim
WORKDIR /opt/orbit
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && mkdir /data && chown 10001 /data
COPY *.py *.txt app.webmanifest ./
COPY web web
USER 10001
ENV TB_BIND=0.0.0.0 TB_DB=/data/world.sqlite
CMD ["python","server.py"]
