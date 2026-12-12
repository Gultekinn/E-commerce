# BLINGG Jewelry Store

**[Open the live demo](https://blingg-demo.netlify.app/)**

BLINGG is a full-stack jewelry storefront I originally built during my **Intern Intelligence** internship and later updated with a redesigned shopping experience, customer accounts, and admin tools.

## What you can do

- Browse rings, earrings, bracelets, and necklaces. Search by name, filter by price, or sort by price in either direction. On mobile, price filters open in a bottom panel.
- Save pieces to Favorites and add them to your bag. Different sizes of the same ring stay on separate lines, with their own quantities.
- Sign in with email or Google through Clerk. You can browse and fill your bag before signing in. Checkout requires an account and returns you to your bag after sign-in.
- Place a demo order and open its receipt from **My Orders**. Receipts show product photos when available, sizes, quantities, status, and the order total. The demo collects no payments.
- Send a message through the contact form.

## Admin tools

The separate admin panel manages products across all four categories and includes an inbox for contact messages. Admins can search registered customers and open each customer's order history.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Storefront | Next.js 16 (Pages Router), React 19, TypeScript, Tailwind CSS |
| Shopping state | Redux Toolkit, browser storage |
| Customer authentication | Clerk |
| API | Node.js, Express, Mongoose |
| Database | MongoDB Atlas |
| Demo hosting | Netlify for the storefront, Render for the API |

The live demo uses a separate catalog and Clerk application.

---

## 📂 Project Structure

```
E-commerce/
├── jewellry/   # Next.js + TypeScript frontend
├── server/     # Node.js / Express backend (REST API)
└── README.md
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
1. Fork the project
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project currently has no license specified. Feel free to reach out to the repository owner if you'd like to use it.

---

## 👤 Author

**Gultekinn** — [GitHub Profile](https://github.com/Gultekinn)
