# API Documentation

Base URL melalui API Gateway:

```text
http://localhost:4000/api
```

## Auth

### Register

`POST /auth/register`

Request:

```json
{
  "name": "Budi",
  "email": "budi@student.ac.id",
  "password": "password123",
  "role": "student"
}
```

Response:

```json
{
  "user": {
    "id": 1,
    "name": "Budi",
    "email": "budi@student.ac.id",
    "role": "student"
  },
  "token": "jwt-token"
}
```

### Login

`POST /auth/login`

Request:

```json
{
  "email": "budi@student.ac.id",
  "password": "password123"
}
```

### Profile

`GET /auth/profile`

Header:

```text
Authorization: Bearer jwt-token
```

## Health Service

### Get Services

`GET /services`

### Create Booking

`POST /bookings`

Header:

```text
Authorization: Bearer jwt-token
```

Request:

```json
{
  "serviceId": 1,
  "complaint": "Demam dan sakit kepala",
  "bookingDate": "2026-07-01T09:00:00.000Z"
}
```

### Get Booking History

`GET /bookings/user/:userId`

### Update Booking Status

`PUT /bookings/:id/status`

Request:

```json
{
  "status": "diproses"
}
```

## Notification Service

### Get Notifications

`GET /notifications/user/:userId`

### Mark As Read

`PUT /notifications/:id/read`
