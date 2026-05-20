# ShopOnline — Backend (ngắn gọn)

Nhẹ và sẵn chạy: backend cho ứng dụng thương mại điện tử, gồm REST + GraphQL, MongoDB, JWT auth.

## Quickstart

1. Sao chép `.env.example` → `.env` và cập nhật `MONGODB_URI` + `JWT_SECRET`.
2. Cài dependencies:

```bash
npm install
```

3. (Tùy chọn) Seed dữ liệu mẫu:

```bash
npm run seed
```

4. Chạy server (development):

```bash
npm run dev
```

5. Mở API docs: `http://localhost:5000/api-docs`
   GraphQL: `http://localhost:5000/graphql`

## Biến môi trường (tối thiểu)

- `PORT` — mặc định `5000`
- `MONGODB_URI` — ví dụ `mongodb://127.0.0.1:27017/shoponline`
- `JWT_SECRET` — khóa bí mật cho JWT

Xem đầy đủ trong `.env.example`.

## Các lệnh chính

- `npm run dev` — chạy dev server (nodemon)
- `npm start` — chạy production
- `npm run seed` — chèn dữ liệu mẫu (admin, categories, products)

## Sử dụng nhanh (Auth)

- Register: `POST /api/auth/register` JSON `{ "name","email","password" }`
- Login: `POST /api/auth/login` JSON `{ "email","password" }` → trả về `token`
- Gọi route bảo vệ bằng header: `Authorization: Bearer <token>`

## Tài nguyên hữu ích

- Swagger UI: `/api-docs` — thử nhanh các REST endpoints
- Postman collection: `postman/ShopOnline.postman_collection.json`

Nếu bạn muốn tôi dọn sâu hơn (format code, lint, xóa file test tạm trong `scripts/`, hoặc tối ưu một module cụ thể), nói rõ phần muốn làm và tôi thực hiện.
