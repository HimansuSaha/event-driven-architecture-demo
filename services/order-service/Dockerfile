FROM node:18-alpine

WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy shared dependencies from context root
COPY ./shared /app/shared

# Copy application code
COPY . .

EXPOSE 3001

CMD ["node", "server.js"]
