
# ==============================================================================
# CertificateFlow - Production Frontend Dockerfile
# ==============================================================================

# ------------------------------------------------------------------------------
# Build stage
# ------------------------------------------------------------------------------
FROM node:20-alpine AS build

WORKDIR /app

# Copy frontend package descriptors from the project-root build context
COPY frontend/package*.json ./

# Install exact dependencies from package-lock.json
RUN npm ci

# Copy frontend source code
COPY frontend/ ./

# Build production React application
RUN npm run build


# ------------------------------------------------------------------------------
# Production stage
# ------------------------------------------------------------------------------
FROM nginx:1.27-alpine AS production

# Remove default Nginx static files
RUN rm -rf /usr/share/nginx/html/*

# Copy production frontend bundle
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom Nginx reverse-proxy configuration
COPY docker/nginx/nginx.conf /etc/nginx/conf.d/default.conf

# Expose HTTP
EXPOSE 80

# Nginx runs in foreground
CMD ["nginx", "-g", "daemon off;"]