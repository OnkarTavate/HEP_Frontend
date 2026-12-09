#!/bin/bash

# Script to start the frontend with IP access enabled

echo "=========================================="
echo "Starting Frontend with IP Access"
echo "=========================================="
echo ""

# Get the local IP address
LOCAL_IP=$(hostname -I | awk '{print $1}')

echo "Your local IP address: $LOCAL_IP"
echo ""
echo "Frontend will be accessible at:"
echo "  - http://localhost:3000 (local only)"
echo "  - http://$LOCAL_IP:3000 (from network)"
echo ""
echo "Make sure BACKEND_HOST is set to '0.0.0.0' in .env"
echo ""

# Check if .env has BACKEND_HOST set
if grep -q "BACKEND_HOST=0.0.0.0" .env; then
    echo "✓ BACKEND_HOST is correctly set to 0.0.0.0"
else
    echo "⚠ WARNING: BACKEND_HOST might not be set correctly in .env"
    echo "  Please ensure .env contains: BACKEND_HOST=0.0.0.0"
fi

echo ""
echo "Starting Next.js development server..."
echo ""

npm run dev
