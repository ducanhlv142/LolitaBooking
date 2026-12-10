# Frontend LoliKun (Create React App 4) -> file tĩnh phục vụ bằng nginx
# Node 16 vì react-scripts 4 lỗi OpenSSL trên Node 17+
FROM node:16-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund
COPY . .
# URL backend được "đóng" vào lúc build. Deploy chung domain thì để chính domain đó.
ARG REACT_APP_BACKEND_URL
ARG REACT_APP_FACEBOOK_APP_ID=""
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL \
    REACT_APP_FACEBOOK_APP_ID=$REACT_APP_FACEBOOK_APP_ID \
    GENERATE_SOURCEMAP=false \
    CI=false
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
