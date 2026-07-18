import storeLogo from "../assets/store-logo.png";

export default function ShopLogo({ className = "", size = 64 }) {
  return (
    <img
      src={storeLogo}
      alt="Sri Lakshmi Sairam Fancy Store"
      width={size}
      height={size}
      className={`rounded-full object-cover shrink-0 ${className}`}
    />
  );
}
