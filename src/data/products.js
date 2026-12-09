const photo = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=720&q=82`;

export const products = [
  { id: 'milk', name: 'Amul Taaza Milk', category: 'dairy', quantity: '500 ml', price: 29, originalPrice: 32, image: photo('photo-1563636619-e9143da7973b'), emoji: '🥛', badge: '9% OFF' },
  { id: 'curd', name: 'Mother Dairy Curd', category: 'dairy', quantity: '400 g', price: 38, originalPrice: 42, image: photo('photo-1488477181946-6428a0291777'), emoji: '🥣', badge: '10% OFF' },
  { id: 'bananas', name: 'Robusta Bananas', category: 'fruits', quantity: '6 pcs', price: 42, originalPrice: 50, image: photo('photo-1571771894821-ce9b6c11b08e'), emoji: '🍌', badge: '16% OFF' },
  { id: 'apples', name: 'Royal Gala Apples', category: 'fruits', quantity: '4 pcs · 500 g', price: 119, originalPrice: 139, image: photo('photo-1560806887-1e4cd0b6cbd6'), emoji: '🍎', badge: '14% OFF' },
  { id: 'tomatoes', name: 'Farm Fresh Tomatoes', category: 'vegetables', quantity: '500 g', price: 24, originalPrice: 30, image: photo('photo-1546094096-0df4bcaaa337'), emoji: '🍅', badge: '20% OFF' },
  { id: 'potatoes', name: 'Fresh Potatoes', category: 'vegetables', quantity: '1 kg', price: 32, image: photo('photo-1518977676601-b53f82aba655'), emoji: '🥔' },
  { id: 'onions', name: 'Red Onions', category: 'vegetables', quantity: '1 kg', price: 36, originalPrice: 42, image: photo('photo-1508747703725-719777637510'), emoji: '🧅', badge: '14% OFF' },
  { id: 'bread', name: 'Harvest Brown Bread', category: 'bakery', quantity: '400 g', price: 48, image: photo('photo-1509440159596-0249088772ff'), emoji: '🍞' },
  { id: 'eggs', name: 'Farm Eggs', category: 'dairy', quantity: '6 pcs', price: 54, originalPrice: 60, image: photo('photo-1518569656558-1f25e69d93d7'), emoji: '🥚', badge: '10% OFF' },
  { id: 'chips', name: 'Classic Salted Chips', category: 'snacks', quantity: '52 g', price: 20, image: photo('photo-1566478989037-eec170784d0b'), emoji: '🥔' },
  { id: 'cola', name: 'Coca-Cola', category: 'beverages', quantity: '750 ml', price: 40, originalPrice: 45, image: photo('photo-1554866585-cd94860890b7'), emoji: '🥤', badge: '11% OFF' },
  { id: 'juice', name: 'Real Orange Juice', category: 'beverages', quantity: '1 L', price: 109, originalPrice: 125, image: photo('photo-1600271886742-f049cd451bba'), emoji: '🧃', badge: '13% OFF' },
  { id: 'paneer', name: 'Fresh Malai Paneer', category: 'dairy', quantity: '200 g', price: 89, image: photo('photo-1631452180519-c014fe946bc7'), emoji: '🧀' },
  { id: 'biscuits', name: 'Good Day Cookies', category: 'snacks', quantity: '200 g', price: 35, originalPrice: 40, image: photo('photo-1499636136210-6f4ee915583e'), emoji: '🍪', badge: '12% OFF' },
  { id: 'noodles', name: 'Maggi Masala Noodles', category: 'snacks', quantity: '2-pack', price: 28, image: photo('photo-1569718212165-3a8278d5f624'), emoji: '🍜' },
  { id: 'rice', name: 'India Gate Basmati Rice', category: 'household', quantity: '1 kg', price: 119, originalPrice: 139, image: photo('photo-1586201375761-83865001e31c'), emoji: '🍚', badge: '14% OFF' },
  { id: 'atta', name: 'Aashirvaad Atta', category: 'household', quantity: '1 kg', price: 62, image: photo('photo-1600628422019-7b6e2d4d7e4f'), emoji: '🌾' },
  { id: 'butter', name: 'Amul Butter', category: 'dairy', quantity: '100 g', price: 58, originalPrice: 62, image: photo('photo-1589985270826-4b7bb135bc9d'), emoji: '🧈', badge: '6% OFF' },
  { id: 'spinach', name: 'Baby Spinach', category: 'vegetables', quantity: '200 g', price: 35, image: photo('photo-1576045057995-568f588f82fb'), emoji: '🥬' },
  { id: 'strawberries', name: 'Fresh Strawberries', category: 'fruits', quantity: '200 g', price: 99, originalPrice: 120, image: photo('photo-1464965911861-746a04b4bca6'), emoji: '🍓', badge: '18% OFF' },
  { id: 'croissant', name: 'Butter Croissant', category: 'bakery', quantity: '2 pcs', price: 69, image: photo('photo-1555507036-ab1f4038808a'), emoji: '🥐' },
  { id: 'shampoo', name: 'Daily Care Shampoo', category: 'personal-care', quantity: '180 ml', price: 119, originalPrice: 140, image: photo('photo-1608248543803-ba4f8c70ae0b'), emoji: '🧴', badge: '15% OFF' },
  { id: 'cleaner', name: 'Citrus Floor Cleaner', category: 'household', quantity: '500 ml', price: 89, image: photo('photo-1585421514284-efb74c2b69ba'), emoji: '🧹' },
  { id: 'chocolate', name: 'Dark Chocolate Bites', category: 'snacks', quantity: '100 g', price: 85, originalPrice: 99, image: photo('photo-1511381939415-e44015466834'), emoji: '🍫', badge: '14% OFF' },
];
