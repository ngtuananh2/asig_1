# ShopOnline Backend API

Backend API cho website thương mại điện tử ShopOnline, xây dựng bằng Node.js, Express, MongoDB, Mongoose, REST API, GraphQL và Swagger.

## Hướng dẫn nhanh

Nếu bạn chỉ cần chạy project ngay, làm theo 5 bước sau:

1. Copy `.env.example` thành `.env` và cấu hình `MONGODB_URI`, `JWT_SECRET`.
2. Cài dependencies bằng `npm install`.
3. Khởi động MongoDB local hoặc dùng MongoDB Atlas.
4. Seed dữ liệu mẫu bằng `npm run seed`.
5. Chạy server bằng `npm run dev` rồi mở `/api-docs` hoặc `/graphql`.

## Hướng dẫn nộp bài

Trước khi nộp, bạn nên kiểm tra 4 thứ sau:

1. Repo GitHub phải là public.
2. File `.env.example` phải có đủ biến môi trường cần thiết.
3. `README.md` phải hướng dẫn chạy project rõ ràng.
4. Có ảnh chụp Swagger UI và GraphQL playground nếu giảng viên yêu cầu minh hoạ.

## Mục tiêu

Repository này là một project mẫu hoàn chỉnh cho bài tập Back-End Development Framework, bao gồm:

- REST API cho toàn bộ module thương mại điện tử.
- GraphQL API chạy chung trên Express server.
- Authentication bằng JWT và bcryptjs.
- Validation bằng Zod.
- Swagger UI tại `/api-docs`.
- Role-based authorization cho `user` và `admin`.

## Công nghệ

- Node.js >= 18
- Express.js
- Apollo Server v4 + GraphQL
- MongoDB + Mongoose
- JWT + bcryptjs
- swagger-jsdoc + swagger-ui-express
- Zod
- dotenv, cors, helmet, morgan, express-rate-limit

## Cấu trúc thư mục

```text
src/
├── config/
├── controllers/
├── routes/
├── graphql/
│   ├── schemas/
│   └── resolvers/
├── models/
├── middlewares/
├── utils/
├── swagger/
├── app.js
└── server.js
seed.js
.env.example
package.json
```

## Tính năng chính

### Authentication

- Đăng ký, đăng nhập, cập nhật hồ sơ.
- JWT middleware cho các route protected.
- Admin-only access cho quản lý category, product, order và danh sách user.

### Category

- CRUD category qua REST và GraphQL.

### Product

- Danh sách sản phẩm có lọc theo category, price, search và pagination.
- CRUD sản phẩm cho admin.

### Cart

- Thêm sản phẩm vào giỏ, cập nhật số lượng, xoá sản phẩm và xoá toàn bộ giỏ.

### Order

- Tạo order từ cart.
- Xem order của user.
- Admin cập nhật trạng thái order.

### Review

- Tạo review và lấy danh sách review theo product.

## Biến môi trường

Copy file `.env.example` thành `.env` và chỉnh giá trị phù hợp.

| Biến             | Mô tả                     |
| ---------------- | ------------------------- |
| `PORT`           | Cổng chạy server          |
| `NODE_ENV`       | Môi trường chạy           |
| `MONGODB_URI`    | MongoDB connection string |
| `JWT_SECRET`     | Secret dùng để ký JWT     |
| `JWT_EXPIRES_IN` | Thời hạn JWT              |
| `CORS_ORIGIN`    | Origin được phép gọi API  |
| `ADMIN_EMAIL`    | Tài khoản admin khi seed  |
| `ADMIN_PASSWORD` | Mật khẩu admin khi seed   |
| `ADMIN_NAME`     | Tên admin khi seed        |

## Cài đặt

```bash
npm install
```

Nếu bạn dùng MongoDB local trên Windows, hãy chắc chắn service MongoDB đã chạy trước khi khởi động server.

## Chạy project

### Development

```bash
npm run dev
```

### Production

```bash
npm start
```

## Thiết lập `.env`

File `.env.example` đã được cung cấp sẵn. Tối thiểu bạn cần cấu hình:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/shoponline
JWT_SECRET=your_super_secret_key
```

Nếu muốn thay đổi thông tin admin được tạo bởi script seed, cập nhật thêm:

```env
ADMIN_EMAIL=admin@shoponline.com
ADMIN_PASSWORD=Admin@123456
ADMIN_NAME=ShopOnline Admin
```

## Seed dữ liệu mẫu

```bash
npm run seed
```

Script seed sẽ tạo:

- 1 admin user
- danh mục mẫu
- sản phẩm mẫu

Tài khoản admin mặc định:

- Email: `admin@shoponline.com`
- Password: `Admin@123456`

## API Docs

- Swagger UI: `/api-docs`
- GraphQL endpoint: `/graphql`

Bạn có thể test GraphQL bằng Apollo Sandbox hoặc GraphiQL nếu công cụ được bật trong môi trường local.

## Cách test từng phần

### 1. Swagger

Mở trình duyệt tại `http://localhost:5000/api-docs` để xem toàn bộ REST API.

### 2. GraphQL

Mở `http://localhost:5000/graphql` và thử các mutation/query như:

- `register`
- `login`
- `me`
- `products`
- `createOrder`

### 3. REST API

Gọi các route protected bằng header:

```http
Authorization: Bearer <JWT_TOKEN>
```

## Bộ request mẫu

Mình đã thêm sẵn file Postman collection tại [postman/ShopOnline.postman_collection.json](postman/ShopOnline.postman_collection.json).

### Cách dùng

1. Mở Postman.
2. Chọn Import.
3. Chọn file collection trong thư mục `postman/`.
4. Tạo environment với biến `baseUrl` và `token`.

### Biến nên khai báo trong Postman

```text
baseUrl = http://localhost:5000
token = <JWT_TOKEN>
```

### Thứ tự test gợi ý

1. `Auth - Register`
2. `Auth - Login`
3. `Auth - Profile`
4. `Categories - Get All`
5. `Products - Get All`
6. `Cart - Add Item`
7. `Orders - Create`
8. `Reviews - Create`

## REST endpoints chính

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/profile`
- `PUT /api/auth/profile`
- `GET /api/users`
- `GET /api/categories`
- `POST /api/categories`
- `PUT /api/categories/:id`
- `DELETE /api/categories/:id`
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`
- `GET /api/cart`
- `POST /api/cart/add`
- `PUT /api/cart/update`
- `DELETE /api/cart/remove/:productId`
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/:id`
- `PUT /api/orders/:id/status`
- `POST /api/products/:id/reviews`
- `GET /api/products/:id/reviews`

## GraphQL operations

- `register`, `login`, `updateProfile`
- `categories`, `createCategory`, `updateCategory`, `deleteCategory`
- `products`, `product`, `createProduct`, `updateProduct`, `deleteProduct`
- `cart`, `addToCart`, `updateCartItem`, `removeFromCart`, `clearCart`
- `orders`, `order`, `createOrder`, `updateOrderStatus`
- `createReview`, `productReviews`

## Ghi chú nộp bài

- Nếu cần nộp GitHub repo public, hãy đẩy toàn bộ project này lên một repository công khai sau khi hoàn thiện.
- Ảnh chụp Swagger UI và GraphQL playground nên được thêm vào README khi bạn chạy xong project local.
- Khi nộp bài, nên giữ lại `README.md`, `.env.example` và `seed.js` để giảng viên dễ chạy lại project.
- Nếu giảng viên muốn kiểm tra nhanh API, hãy dùng thêm collection Postman đã kèm trong repo.
