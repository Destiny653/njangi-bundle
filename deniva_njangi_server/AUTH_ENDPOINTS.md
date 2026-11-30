# Authentication Endpoints

## Overview
The authentication system now has clear, separate login endpoints for both **Members** and **Organizations**.

## Member Authentication

### 1. Member Login (Request OTP)
**Endpoint:** `POST /auth/member/login`

**Request Body:**
```json
{
  "email": "member@example.com",
  "passcode": "123456"
}
```

**Response:**
```json
{
  "message": "OTP sent to your phone"
}
```

**Description:** 
- Validates member email and passcode
- Generates a 6-digit OTP
- Sends OTP to member's phone (currently mocked in logs)
- OTP expires in 10 minutes

---

### 2. Member Verify OTP
**Endpoint:** `POST /auth/member/verify`

**Request Body:**
```json
{
  "email": "member@example.com",
  "code": "123456"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "member@example.com"
  }
}
```

**Description:**
- Verifies the OTP code
- Returns JWT access token
- Returns user information

---

## Organization Authentication

### 3. Organization Login (Request OTP)
**Endpoint:** `POST /auth/org/login`

**Request Body:**
```json
{
  "slug": "my-organization",
  "passcode": "123456"
}
```

**Response:**
```json
{
  "message": "OTP sent to admin phone"
}
```

**Description:**
- Validates organization slug and passcode
- Generates a 6-digit OTP
- Sends OTP to organization admin's phone (currently mocked in logs)
- OTP expires in 10 minutes

---

### 4. Organization Verify OTP
**Endpoint:** `POST /auth/org/verify`

**Request Body:**
```json
{
  "slug": "my-organization",
  "code": "123456"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "organisation": {
    "id": "org-id",
    "name": "My Organization",
    "slug": "my-organization"
  }
}
```

**Description:**
- Verifies the OTP code
- Returns JWT access token with organization context
- Returns organization information

---

## Security Features

1. **Two-Factor Authentication (2FA):**
   - Step 1: Validate credentials (email/passcode or slug/passcode)
   - Step 2: Verify OTP sent to phone

2. **Password Hashing:**
   - Member passwords are hashed using bcrypt

3. **OTP Expiration:**
   - OTPs expire after 10 minutes
   - Old OTPs are automatically deleted when requesting new ones

4. **JWT Tokens:**
   - Secure token-based authentication
   - Tokens contain user/org identification

5. **Validation:**
   - All inputs are validated using class-validator
   - Email format validation
   - Minimum length requirements for passcodes and OTP codes

---

## Testing

You can test these endpoints using the Swagger UI at:
`http://localhost:3000/api`

Or using curl:

```bash
# Member Login
curl -X POST http://localhost:3000/auth/member/login \
  -H "Content-Type: application/json" \
  -d '{"email": "member@example.com", "passcode": "123456"}'

# Member Verify
curl -X POST http://localhost:3000/auth/member/verify \
  -H "Content-Type: application/json" \
  -d '{"email": "member@example.com", "code": "123456"}'

# Organization Login
curl -X POST http://localhost:3000/auth/org/login \
  -H "Content-Type: application/json" \
  -d '{"slug": "my-org", "passcode": "123456"}'

# Organization Verify
curl -X POST http://localhost:3000/auth/org/verify \
  -H "Content-Type: application/json" \
  -d '{"slug": "my-org", "code": "123456"}'
```
