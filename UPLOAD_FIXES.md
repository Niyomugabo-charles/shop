# Fix for ERR_CONNECTION_CLOSED Error and Image Upload

## Root Causes Identified

1. **Missing upload directories** - The `backend/uploads/products` and `backend/uploads/merchants` directories did not exist, causing the server to crash when attempting to save uploaded files.

2. **Missing `name` attribute on file input** - The product image input in `merchat.html` was missing `name="image"`, which Multer requires to process the uploaded file.

3. **Insufficient error handling** - Multer errors were not being caught properly, causing unhandled exceptions that crashed the request.

4. **Body parser order** - The `express.json()` and `express.urlencoded()` middlewares were potentially interfering with `multipart/form-data` requests.

## Fixes Applied

### 1. Created Upload Directories
```bash
backend/uploads/products/
backend/uploads/merchants/
```

### 2. Fixed File Input in merchant.html
```html
<!-- Before -->
<input type="file" id="productImage" accept="image/*">

<!-- After -->
<input type="file" id="productImage" name="image" accept="image/*">
```

### 3. Enhanced Upload Error Handling (upload.js)
- Added try-catch for directory creation
- Added `handleUploadError` middleware to catch Multer errors
- Returns proper JSON error responses instead of crashing
- Handles file size limits, file count limits, and invalid file types

### 4. Improved Server Configuration (server.js)
- **CORS**: Enhanced headers for file uploads with proper credentials
- **Security**: Updated CSP to include upload capabilities
- **Body parsers**: Increased limits to 10MB, moved after static files
- **Logging**: Added detailed request logging (skip static assets)
- **Error handling**: Added global handlers for unhandled rejections and uncaught exceptions
- **Static files**: Fixed paths (removed duplicate middleware)

### 5. Added Debug Logging (productController.js)
- Detailed console logs for product creation
- Shows uploaded filename and product ID

## Testing the Fix

### Step 1: Restart the Server
```bash
cd backend
npm start
```
Watch for any error messages on startup.

### Step 2: Test Health Endpoint
```bash
node test-connection.js
```
Should output: `✅ Server is responding correctly`

### Step 3: Test Image Upload in Merchant Dashboard
1. Open `http://localhost:3000/merchat.html`
2. Login with demo credentials:
   - Email: `merchant@fashionhub.com`
   - Password: `merchant123`
3. Go to Products → Add Product
4. Fill in details and select an image file (< 5MB)
5. Click "Save Product"

**Expected behavior**: Product saves successfully, image appears in product table.

**If it fails**: Check server console for detailed error logs.

## Common Issues & Solutions

### "Failed to load resource: net::ERR_CONNECTION_CLOSED"
- **Cause**: Server crashed during request
- **Solution**: Check server console for error stack traces
- **Fix Applied**: Added unhandled rejection handlers to keep server alive

### Image not showing after upload
- **Cause**: Path issue or missing file
- **Solution**:
  1. Check `backend/uploads/products/` directory for uploaded file
  2. Verify `image_url` in database contains `/uploads/products/filename.jpg`
  3. Ensure static middleware is serving `/uploads` correctly

### "File too large" error
- **Fix**: Increase limit in `upload.js`: `limits: { fileSize: 10 * 1024 * 1024 }`

### "Only image files are allowed"
- **Fix**: Supported types are `jpeg`, `jpg`, `png`, `gif`, `webp` (see `upload.js` line 31)

## File Paths Reference

- **Server**: `backend/server.js`
- **Upload config**: `backend/upload.js`
- **Product controller**: `backend/productController.js`
- **Merchant frontend**: `front end/merchat.html`
- **Upload directories**: 
  - `backend/uploads/products/`
  - `backend/uploads/merchants/`
- **Test script**: `backend/test-connection.js`

## Next Steps

1. Test with various image sizes and formats
2. Verify product images display correctly in customer interface
3. Consider adding image compression/resizing for optimization
4. Implement cleanup of orphaned files when products are deleted
5. Add progress indicator for large file uploads
