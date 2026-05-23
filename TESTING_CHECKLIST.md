# Checklist: Warung & Agen Products Separation

## ✅ Pre-Implementation

- [ ] Backup database
- [ ] Stop backend server
- [ ] Stop frontend server

## ✅ Database Migration

```bash
# Run migration
mysql -u root -p warung_agen < SEPARATE_WARUNG_AGEN_PRODUCTS.sql

# Verify migration (optional)
# Login to MySQL and run:
# DESC products; 
# (Check if warung_id column exists)
```

- [ ] Migration executed successfully
- [ ] No SQL errors in console

## ✅ Backend Setup

```bash
# Restart backend
npm start
```

- [ ] Backend started without errors
- [ ] Check logs untuk "Product routes updated" message
- [ ] No database connection errors

## ✅ Frontend Setup

```bash
# Rebuild frontend (if needed)
npm run build

# Or just restart dev server
npm run dev
```

- [ ] Frontend started without errors
- [ ] No build errors in console
- [ ] Browser opens without issues

## ✅ Functional Testing

### Test 1: Warung Can Add Products
1. [ ] Login as Warung user
2. [ ] Navigate to "Daftar Produk" page
3. [ ] Verify "+ Tambah Produk" button is **ENABLED** (tidak disabled)
4. [ ] Verify **NO WARNING MESSAGE** about Agen connection
5. [ ] Click button dan open modal
6. [ ] Enter product details:
   - Nama: "Test Product"
   - Harga: 10000
   - Stok: 50
7. [ ] Click "Tambah Produk"
8. [ ] Verify success message: "Produk berhasil ditambahkan"
9. [ ] Modal closes automatically
10. [ ] Product appears in table

### Test 2: Warung Can Edit Products
1. [ ] Find the product just created
2. [ ] Click "Edit" button
3. [ ] Change product details
4. [ ] Click "Simpan Perubahan"
5. [ ] Verify success message
6. [ ] Verify product updated in table

### Test 3: Warung Can Delete Products
1. [ ] Find a product
2. [ ] Click "Hapus" button
3. [ ] Confirm deletion in dialog
4. [ ] Verify product removed from table

### Test 4: Dashboard Shows Warung Products
1. [ ] Go to Dashboard
2. [ ] Verify products appear in stats ("X Pcs")
3. [ ] Verify products can be selected in order form
4. [ ] Create test order (optional)

### Test 5: Transaction Page Shows Warung Products
1. [ ] Go to "Transaksi" page
2. [ ] Verify products appear in POS list
3. [ ] Try adding product to cart
4. [ ] Verify operations work correctly

## ✅ API Verification

### Test Endpoints (using Postman or curl)

```bash
# Get warung products
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:3000/api/products

# Create product
curl -X POST -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"nama_produk":"Test","harga":5000,"stok":10}' \
  http://localhost:3000/api/products

# Update product
curl -X PUT -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"nama_produk":"Updated","harga":6000,"stok":15}' \
  http://localhost:3000/api/products/1

# Delete product
curl -X DELETE -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:3000/api/products/1
```

- [ ] All endpoints return correct responses
- [ ] No 401/403 authorization errors
- [ ] Data persists correctly

## ✅ Edge Cases

### Test: Warung Without Agent
1. [ ] Ensure warung NOT connected to agent
2. [ ] Still able to add products
3. [ ] Products show in list
4. [ ] No error messages

### Test: Multiple Warungs
1. [ ] Create/Login as Warung A
2. [ ] Add Product A
3. [ ] Logout and login as Warung B
4. [ ] Verify Product A doesn't appear (different warung)
5. [ ] Add Product B
6. [ ] Verify only Product B appears

### Test: Agent Products Still Work
1. [ ] Login as Agent
2. [ ] Try to add product (if UI exists)
3. [ ] Verify API accepts it
4. [ ] Verify product has agen_id (not warung_id)

## ✅ Browser Compatibility

- [ ] Chrome/Edge: Working
- [ ] Firefox: Working
- [ ] Safari: Working (if applicable)

## ✅ Performance

- [ ] Page load time < 2 seconds
- [ ] Product list load smooth
- [ ] Modal open/close instant
- [ ] Add/Edit/Delete operations fast

## ✅ Error Handling

- [ ] Try add product with empty fields → Shows error
- [ ] Try invalid price (negative) → Shows error
- [ ] Network error simulation → Shows error message
- [ ] Logout during operation → Redirects to login

## ✅ Documentation

- [ ] SEPARATE_WARUNG_AGEN_PRODUCTS.sql exists
- [ ] WARUNG_AGEN_SEPARATION_GUIDE.md exists
- [ ] IMPLEMENTATION_SUMMARY.md exists
- [ ] This checklist completed

## 📝 Notes

Record any issues found during testing:
```
Issue 1: 
Solution:

Issue 2:
Solution:

Issue 3:
Solution:
```

## ✅ Final Verification

- [ ] All tests passed
- [ ] No errors in browser console
- [ ] No errors in backend logs
- [ ] Database data intact
- [ ] Ready for production deployment

---

## 🚀 Rollback Plan (If Needed)

If something goes wrong:

```bash
# 1. Stop servers
# 2. Restore database from backup
# 3. Revert code changes (git revert)
# 4. Restart servers
```

- [ ] Backup ready
- [ ] Rollback plan understood
- [ ] Emergency contact available

---

**Testing Date**: ________________
**Tested By**: ________________
**Status**: [ ] PASSED [ ] FAILED (describe issues above)

**Sign Off**: ________________

