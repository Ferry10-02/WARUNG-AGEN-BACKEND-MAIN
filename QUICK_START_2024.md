# Quick Start Guide - Warung Agen System (May 14, 2026)

## 🚀 Start Development Servers

### Terminal 1 - Backend
```bash
cd c:\project-node\warung_agen_backend-main
npm start
# Server runs on http://localhost:3000
```

### Terminal 2 - Frontend
```bash
cd c:\project-node\warung_agen_backend-main\frontend
npm run dev
# Server runs on http://localhost:3001
```

## 🔑 Test Credentials

### Warung Account
```
Email: test@warung.com
Password: password123
```

### Other Roles (if needed)
- Register new admin at: http://localhost:3001/register
- Register new agen at: http://localhost:3001/register
- Register new warung at: http://localhost:3001/register

## 📍 Access Points

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000/api
- **API Documentation**: See `API_DOCUMENTATION.md`

## 🛠️ Common Tasks

### Check if backend is running
```bash
curl http://localhost:3000
# Should return JSON with status OK
```

### Check database connection
Backend logs on startup will show:
```
✅ Database Ready
```

### View database schema
```bash
mysql -u root warung_agen -e "DESC products;"
# Should show warung_id column
```

### Reset/Clear Database (CAUTION - loses all data)
```bash
# Backup first!
mysql -u root warung_agen < database.sql
npm start  # Backend will auto-migrate
```

## 📊 Key Files Location

| Component | Path |
|-----------|------|
| Backend Server | `server.js` |
| Database Config | `config/db.js` |
| Routes | `routes/` |
| Controllers | `controllers/` |
| Services | `services/` |
| Frontend App | `frontend/` |
| Frontend Pages | `frontend/pages/` |
| Database Schema | `database.sql` |

## ✅ What's Working

- ✅ Warung registration and login
- ✅ Warung can manage products independently
- ✅ Products display in dashboard, POS, and transaction pages
- ✅ Dashboard shows analytics and metrics
- ✅ POS system functional for transactions
- ✅ Database auto-migration on server startup
- ✅ Email verification for registration
- ✅ JWT-based authentication
- ✅ Role-based access control

## 🐛 Known Issues

None currently. All systems operational.

## 📞 Support

For detailed information, see:
- `FINAL_STATUS_REPORT.md` - Complete system status
- `API_DOCUMENTATION.md` - API endpoints and usage
- `WARUNG_AGEN_SEPARATION_GUIDE.md` - Architecture and design
- `TESTING_CHECKLIST.md` - Quality assurance checklist

---

Last Updated: May 14, 2026 ✅
