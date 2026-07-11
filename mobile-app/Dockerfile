FROM node:20-alpine

WORKDIR /app

# Install git/bash in case Expo CLI needs them
RUN apk add --no-cache bash git

COPY package*.json ./

RUN npm install

COPY . .

# Expose Metro Bundler port
EXPOSE 8081

# Set the environment variable to allow connections outside the container
ENV EXPO_DEVTOOLS_LISTEN_ADDRESS=0.0.0.0

CMD ["npx", "expo", "start", "--lan"]
