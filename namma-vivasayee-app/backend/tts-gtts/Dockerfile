FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
ENV GTTS_HOST=0.0.0.0 GTTS_PORT=5005
EXPOSE 5005
USER nobody
CMD ["python", "app.py"]
