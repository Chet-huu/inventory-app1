import { Link } from 'react-router-dom';

export default function ItemCard({ item }) {
  const isLowStock = item.quantity <= item.lowStockThreshold;

  return (
    <Link to={`/items/${item._id}`} className="item-card">
      <div className="item-card-thumb">
        {item.thumbnailUrl ? (
          <img src={item.thumbnailUrl} alt={item.name} />
        ) : (
          <div className="item-card-thumb-placeholder">{item.name.charAt(0).toUpperCase()}</div>
        )}
        <span className={`badge ${isLowStock ? 'badge-danger' : 'badge-success'}`}>
          {isLowStock ? 'Low stock' : 'In stock'}
        </span>
      </div>
      <div className="item-card-body">
        <p className="item-card-name">{item.name}</p>
        <div className="item-card-meta">
          <span className="item-card-price">${item.price.toFixed(2)}</span>
          <span className={`item-card-qty ${isLowStock ? 'text-danger' : ''}`}>qty {item.quantity}</span>
        </div>
      </div>
    </Link>
  );
}
