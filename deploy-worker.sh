#!/bin/bash
npm run build &&
docker compose build worker &&
docker compose up -d worker
