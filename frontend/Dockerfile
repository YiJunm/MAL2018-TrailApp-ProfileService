FROM python:3.11-slim
WORKDIR /app
COPY server.py ./
COPY index.html login.html ./public/
COPY css/ ./public/css/
COPY js/ ./public/js/
EXPOSE 8080
CMD ["python", "server.py"]
