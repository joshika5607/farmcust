
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import AdminPanel from "./AdminPanel";
import "./App.css";

const imageByName = {
  apple: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=900",
  banana: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=900",
  mango: "https://ichef.bbci.co.uk/images/ic/1920x1080/p06hk0h6.jpg",
  orange: "https://images.unsplash.com/photo-1547514701-42782101795e?w=900",
  grapes: "https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=900",
  papaya: "https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=900",
  pineapple: "https://cdn.zeptonow.com/production/ik-seo/cms/product_variant/cd196c76-029d-4bfa-b4c4-a6a3e1513a2d/Pineapple.jpeg",
  potato: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=900",
  tomato: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=900",
  carrot: "https://images.unsplash.com/photo-1445282768818-728615cc910a?w=900",
  spinach: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=900",
  almond: "https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=900",
  cashew: "https://nutessentials.com/cdn/shop/files/image_339f6702-bb52-4354-b44f-bfd2001a969b.png?v=1773145649&width=900",
  pistachio: "https://cdn.salla.sa/VqAqal/8fd02b8d-8dbe-48e1-91e9-d6ac4d231668-1000x1000-Ju3oO74HYeImU3wGxSUkf3Bg2sBfCbYMrqANqGGY.png",
  onion: "https://images.unsplash.com/photo-1688043045714-8f29c131eaf6?auto=format&fit=crop&fm=jpg&q=85&w=900",
  raisin: "https://digital.loblaws.ca/PCX/20105070_KG/en/1/20105070_en_front_800.png",
  cucumber: "https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&fm=jpg&q=85&w=900",
  walnut: "https://zamaorganics.com/cdn/shop/files/dd_41.png?v=1753425530&width=1080",
};

const fallbackImage =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?w=900";

const MAX_PRODUCT_UNITS = 20;
const FREE_DELIVERY_MINIMUM = 99;
const DELIVERY_CHARGE = 27;
const DISCOUNT_MINIMUM = 499;
const DISCOUNT_RATE = 0.10;

// Identify the way each product should be sold.
function getProductUnitType(product) {
  const name = (product.name || "").toLowerCase().trim();

  if (name.includes("custard apple")) return "weight";
  if (name.includes("pomegranate")) return "pomegranate-size";

  // These leafy vegetables are sold in packs.
  if (
    name.includes("spinach") ||
    name.includes("mint") ||
    name.includes("coriander") ||
    name.includes("corindor") ||
    name.includes("cilantro") ||
    name.includes("curry leaf") ||
    name.includes("curry leaves")
    name.includes("gongura")
  ) {
    return "pack";
  }

  if (
    name.includes("avocado") ||
    name.includes("kiwi") ||
    name.includes("strawberr")
  ) {
    return "box";
  }

  if (name.includes("banana")) return "piece";
  if (name.includes("pineapple")) return "weight";
  if (name.includes("apple")) return "apple-size";

  return "weight";
}

function formatWeight(units) {
  const grams = units * 250;

  if (grams >= 1000) {
    return `${grams / 1000} kg`;
  }

  return `${grams} gm`;
}

function formatProductQuantity(product, quantity, appleSize = "Small") {
  const unitType = getProductUnitType(product);

  if (unitType === "pack") {
    return `${quantity} ${quantity === 1 ? "Pack" : "Packs"}`;
  }

  if (unitType === "box") {
    return `${quantity} ${quantity === 1 ? "Box" : "Boxes"}`;
  }

  if (unitType === "piece") {
    return `${quantity} ${quantity === 1 ? "Piece" : "Pieces"}`;
  }

  if (unitType === "apple-size") {
    return `${quantity} ${appleSize} ${quantity === 1 ? "Apple" : "Apples"}`;
  }

  if (unitType === "pomegranate-size") {
    return `${quantity} ${appleSize} ${
      quantity === 1 ? "Pomegranate" : "Pomegranates"
    }`;
  }

  return formatWeight(quantity);
}

// Return the selling price for one selected unit of a product.
function getProductUnitPrice(product, appleSize = "Small") {
  const unitType = getProductUnitType(product);
  const unitPrices = product.unit_prices || {};

  if (unitType === "pack") {
    return Number(unitPrices.pack ?? product.price ?? 0);
  }

  if (unitType === "box") {
    return Number(unitPrices.box ?? product.price ?? 150);
  }

  if (unitType === "piece") {
    return Number(unitPrices.piece ?? product.price ?? 5);
  }

  if (
    unitType === "apple-size" ||
    unitType === "pomegranate-size"
  ) {
    const sizePrices = {
      Small: 160,
      Medium: 200,
      Large: 260,
      ...unitPrices,
    };

    return Number(sizePrices[appleSize] ?? sizePrices.Small);
  }

  return Number(product.price) / 4;
}

// Prefer the image stored in Supabase for each product.

function getProductImage(product) {
  const name = (product.name || "").toLowerCase();

  // Prefer the WebP image uploaded to Supabase.
  if (product.image_url?.startsWith("https://")) {
    return product.image_url;
  }

  if (name.includes("pineapple")) return imageByName.pineapple;
  if (name.includes("walnut")) return imageByName.walnut;

  const match = Object.keys(imageByName).find((key) =>
    name.includes(key)
  );

  return match ? imageByName[match] : fallbackImage;
}


function normalizeCategory(value = "") {
  const category = value.toLowerCase().trim();

  if (category.includes("dry")) return "Dry Fruits";

  if (category.includes("vegetable") || category === "veg") {
    return "Vegetables";
  }

  if (category.includes("fruit")) return "Fruits";

  return value;
}

const categoryTiles = [
  {
    name: "Fruits",
    caption: "Sweet, seasonal & fresh",
    image: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=900",
  },
  {
    name: "Vegetables",
    caption: "Everyday farm goodness",
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900",
  },
  {
    name: "Dry Fruits",
    caption: "Wholesome everyday snacks",
    image: "https://images.unsplash.com/photo-1608797178974-15b35a64ede9?w=900",
  },
];

// Farmcust delivery PIN codes.
const deliveryAreas = {
  "524101": "Gudur",
  "524406": "Chennur / Nellatur",
  "524405": "Manubolu",
};

const categories = ["All", "Fruits", "Vegetables", "Dry Fruits"];

const trackingSteps = [
  {
    status: "Placed",
    title: "Order Placed",
    description: "We have received your order.",
  },
  {
    status: "Confirmed",
    title: "Order Confirmed",
    description: "Your order has been confirmed.",
  },
  {
    status: "Preparing",
    title: "Preparing Your Order",
    description: "We are getting your items ready.",
  },
  {
    status: "Out for Delivery",
    title: "Out for Delivery",
    description: "Your order is on its way.",
  },
  {
    status: "Delivered",
    title: "Delivered",
    description: "Your order has been delivered.",
  },
];

function TrackingTimeline({ result }) {
  if (!result) return null;

  const currentStepIndex = trackingSteps.findIndex(
    (step) => step.status === result.order_status
  );

  return (
    <div className="tracking-progress">
      <div className="tracking-order-heading">
        <strong>Order #{result.order_id}</strong>
        <span>Current status: {result.order_status}</span>
      </div>

      {currentStepIndex === -1 ? (
        <p className="tracking-unknown-status">
          Your order status is currently "{result.order_status}".
          Please contact Farmcust for more information.
        </p>
      ) : (
        <div className="tracking-steps">
          {trackingSteps.map((step, index) => {
            const completed = index < currentStepIndex;
            const current = index === currentStepIndex;

            return (
              <div
                className={`tracking-step ${
                  completed ? "completed" : ""
                } ${current ? "current" : ""}`}
                key={step.status}
              >
                <div className="tracking-step-marker">
                  {completed ? "✓" : current ? "●" : index + 1}
                </div>

                <div className="tracking-step-content">
                  <strong>{step.title}</strong>
                  <p>{step.description}</p>

                  {current && (
                    <span className="tracking-current-label">
                      CURRENT STATUS
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connection, setConnection] = useState("Connecting...");
  const [productRefresh, setProductRefresh] = useState(0);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  // Cart stores the number of selected units for each product.
  const [cart, setCart] = useState({});
  const [selectedWeights, setSelectedWeights] = useState({});
  const [selectedAppleSizes, setSelectedAppleSizes] = useState({});
  const [cartOpen, setCartOpen] = useState(false);
  const [cartMessage, setCartMessage] = useState("");

  const toastTimer = useRef(null);
  const shopSectionRef = useRef(null);

  const [pincode, setPincode] = useState("");
  const [deliveryPlace, setDeliveryPlace] = useState("India");
  const [pincodeMessage, setPincodeMessage] = useState("");

  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [accountOpen, setAccountOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [showAuthPassword, setShowAuthPassword] = useState(false);

  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressMessage, setAddressMessage] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);

  // Customer feedback entered during checkout.
  const [specialInstructions, setSpecialInstructions] = useState("");

  const [orderHistory, setOrderHistory] = useState([]);
  const [orderHistoryLoading, setOrderHistoryLoading] = useState(false);
  const [orderHistoryMessage, setOrderHistoryMessage] = useState("");

  // First-order delivery offer.
  const [isFirstOrder, setIsFirstOrder] = useState(false);
  const [firstOrderChecked, setFirstOrderChecked] = useState(false);

  // Order tracking.
  const [trackingOrderId, setTrackingOrderId] = useState("");
  const [trackingPhone, setTrackingPhone] = useState("");
  const [trackingResult, setTrackingResult] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [trackingOpen, setTrackingOpen] = useState(false);

  const [addressForm, setAddressForm] = useState({
    full_name: "",
    phone: "",
    address_line: "",
    city: "",
    state: "",
    pincode: "",
  });

  // Load products from Supabase.
  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("id", { ascending: true });

      if (!active) return;

      if (error) {
        console.error("Supabase products error:", error);
        setConnection("Connection unavailable");
      } else {
        setProducts(
          (data || []).map((product) => ({
            ...product,
            image: getProductImage(product),
            displayCategory: normalizeCategory(product.category),
            unit: "1 kg",
          }))
        );

        setConnection("Connected");
      }

      setLoading(false);
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [productRefresh]);

  // Check login status and detect password recovery links.
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setUser(data.session?.user ?? null);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);

      if (event === "PASSWORD_RECOVERY") {
        setRecoveryMode(true);
        setRecoveryMessage("");
        setNewPassword("");
        setConfirmPassword("");
        setShowNewPassword(false);
        setShowConfirmPassword(false);
        setAuthOpen(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Check whether the logged-in customer has placed an order before.
  useEffect(() => {
    let active = true;

    async function checkFirstOrder() {
      setFirstOrderChecked(false);

      if (!user) {
        setIsFirstOrder(false);
        setFirstOrderChecked(true);
        return;
      }

      const { count, error } = await supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      if (!active) return;

      if (error) {
        console.error("First-order check error:", error);
        setIsFirstOrder(false);
      } else {
        setIsFirstOrder(count === 0);
      }

      setFirstOrderChecked(true);
    }

    checkFirstOrder();

    return () => {
      active = false;
    };
  }, [user]);

  // Load saved addresses.
  async function loadAddresses() {
    if (!user) return;

    setAddressLoading(true);
    setAddressMessage("");

    const { data, error } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setAddressMessage(error.message);
    } else {
      const savedAddresses = data || [];
      setAddresses(savedAddresses);

      setSelectedAddressId((previous) => {
        if (
          previous &&
          savedAddresses.some(
            (address) => String(address.id) === String(previous)
          )
        ) {
          return previous;
        }

        return savedAddresses.length
          ? String(savedAddresses[0].id)
          : "";
      });
    }

    setAddressLoading(false);
  }

  // Track an order using order ID and registered mobile number.
  async function trackOrder(event) {
    event.preventDefault();

    setTrackingResult(null);
    setTrackingError("");

    if (!trackingOrderId.trim() || !trackingPhone.trim()) {
      setTrackingError("Please enter your order ID and mobile number.");
      return;
    }

    if (!/^[0-9+\s()-]{10,16}$/.test(trackingPhone.trim())) {
      setTrackingError("Please enter a valid mobile number.");
      return;
    }

    setTrackingLoading(true);

    try {
      const { data, error } = await supabase.rpc("track_order", {
        p_order_id: trackingOrderId.trim(),
        p_phone: trackingPhone.trim(),
      });

      if (error) throw error;

      if (!data || data.length === 0) {
        setTrackingError(
          "No matching order found. Please check your order ID and mobile number."
        );
      } else {
        setTrackingResult(data[0]);
      }
    } catch (error) {
      console.error("Tracking error:", error);
      setTrackingError("Unable to track your order. Please try again.");
    } finally {
      setTrackingLoading(false);
    }
  }

  // Load customer order history.
  async function loadOrderHistory() {
    if (!user) return;

    setOrderHistoryLoading(true);
    setOrderHistoryMessage("");

    const { data, error } = await supabase
      .from("orders")
      .select("id, total, status, payment_method, created_at, items")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Order history error:", error);
      setOrderHistoryMessage(
        "Could not load your orders. Please try again."
      );
    } else {
      setOrderHistory(data || []);
    }

    setOrderHistoryLoading(false);
  }

  // Load addresses and order history when account opens.
  useEffect(() => {
    if (accountOpen && user) {
      loadAddresses();
      loadOrderHistory();
    }
  }, [accountOpen, user]);

  // Load addresses when basket opens.
  useEffect(() => {
    if (cartOpen && user) {
      loadAddresses();
    }
  }, [cartOpen, user]);

  // Search and category filtering.
  const filteredProducts = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        category === "All" || product.displayCategory === category;

      const searchableText = [
        product.name,
        product.category,
        product.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        searchText === "" || searchableText.includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [products, category, search]);

  // Scroll to products when searching.
  useEffect(() => {
    if (!search.trim()) return;

    const timer = window.setTimeout(() => {
      shopSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  // Convert the basket into items with the correct unit label.
  const cartItems = products
    .filter((product) => cart[product.id])
    .map((product) => {
      const quantity = cart[product.id];
      const unitType = getProductUnitType(product);
      const appleSize = selectedAppleSizes[product.id] || "Small";
      const weightGrams = unitType === "weight" ? quantity * 250 : null;

      const unitPrice = getProductUnitPrice(product, appleSize);
      const lineTotal = unitPrice * quantity;

      return {
        ...product,
        quantity,
        unitType,
        appleSize,
        weightGrams,
        weightLabel: formatProductQuantity(product, quantity, appleSize),
        unitPrice,
        lineTotal,
      };
    });

  // Number of different products in the basket.
  const cartCount = cartItems.length;

  // Product subtotal before discount and delivery.
  const total = cartItems.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );

  // 10% discount applies only when subtotal is above ₹499.
  const discount =
    total > DISCOUNT_MINIMUM
      ? Math.round(total * DISCOUNT_RATE * 100) / 100
      : 0;

  // First order or subtotal of ₹99 and above gets free delivery.
  const shippingCharge =
    total === 0 ||
    (firstOrderChecked && isFirstOrder) ||
    total >= FREE_DELIVERY_MINIMUM
      ? 0
      : DELIVERY_CHARGE;

  const grandTotal = total - discount + shippingCharge;

  function showCartMessage(message) {
    setCartMessage(message);

    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }

    toastTimer.current = window.setTimeout(() => {
      setCartMessage("");
    }, 5000);
  }

  // Add the selected weight, pack, box, piece or size to the basket.
  function addToCart(id) {
    const product = products.find((item) => item.id === id);

    if (!product) return;

    const currentUnits = cart[id] || 0;

    if (currentUnits >= MAX_PRODUCT_UNITS) {
      showCartMessage("Maximum order limit is 20 units per product.");
      return;
    }

    if (currentUnits === 0) {
      const initialUnits = selectedWeights[id] || 1;

      setCart((previous) => ({
        ...previous,
        [id]: Math.min(initialUnits, MAX_PRODUCT_UNITS),
      }));
    } else {
      setCart((previous) => ({
        ...previous,
        [id]: Math.min(previous[id] + 1, MAX_PRODUCT_UNITS),
      }));
    }

    showCartMessage(`${product.name} added to your basket`);
  }

  // Remove one selected unit from the basket.
  function removeFromCart(id) {
    setCart((previous) => {
      const updated = { ...previous };

      if (updated[id] > 1) {
        updated[id] -= 1;
      } else {
        delete updated[id];
      }

      return updated;
    });
  }

  // Check delivery PIN code.
  function checkPincode(event) {
    event.preventDefault();

    const cleanedPincode = pincode.trim();

    if (!/^[0-9]{6}$/.test(cleanedPincode)) {
      setPincodeMessage("Please enter a valid 6-digit PIN code.");
      return;
    }

    const place = deliveryAreas[cleanedPincode];

    if (place) {
      setDeliveryPlace(place);
      setPincodeMessage(`Great! We deliver to ${place}.`);
    } else {
      setDeliveryPlace("India");
      setPincodeMessage(
        "Sorry! Delivery is currently available only in our listed service areas."
      );
    }
  }

  // Login and signup.
  async function handleAuthSubmit(event) {
    event.preventDefault();
    setAuthLoading(true);
    setAuthMessage("");

    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          setPassword("");
          setAuthOpen(false);
          showCartMessage("Welcome to Farmcust! Your account is ready.");
        } else {
          setAuthMessage(
            "Account created, but automatic login was not completed. Please check your Supabase email confirmation settings."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (error) throw error;

        setPassword("");
        setAuthOpen(false);
        showCartMessage("Welcome back to Farmcust!");
      }
    } catch (error) {
      setAuthMessage(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  // Send password recovery email.
  async function handleForgotPassword() {
    setAuthMessage("");

    if (!email.trim()) {
      setAuthMessage("Please enter your registered email address first.");
      return;
    }

    setAuthLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: window.location.origin }
      );

      if (error) throw error;

      setAuthMessage(
        "Password reset link sent! Please check your email inbox and spam folder."
      );
    } catch (error) {
      setAuthMessage(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  // Update password after opening a recovery link.
  async function handlePasswordReset(event) {
    event.preventDefault();
    setRecoveryMessage("");

    if (newPassword.length < 6) {
      setRecoveryMessage("Password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setRecoveryMessage("Passwords do not match.");
      return;
    }

    setRecoveryLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setRecoveryMessage(
        "Password updated successfully! You can now log in."
      );

      setNewPassword("");
      setConfirmPassword("");

      window.setTimeout(() => {
        setRecoveryMode(false);
        setAuthMode("login");
        setAuthMessage("Your password has been changed. Please log in.");
        setAuthOpen(true);
      }, 1500);
    } catch (error) {
      setRecoveryMessage(error.message);
    } finally {
      setRecoveryLoading(false);
    }
  }

  // Logout.
  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      showCartMessage(error.message);
      return;
    }

    setUser(null);
    setAddresses([]);
    setSelectedAddressId("");
    setOrderHistory([]);
    setOrderHistoryMessage("");
    setIsFirstOrder(false);
    setFirstOrderChecked(true);
    setAccountOpen(false);
    setCartOpen(false);
  }

  // Save delivery address.
  async function saveAddress(event) {
    event.preventDefault();

    if (!user) return;

    setAddressLoading(true);
    setAddressMessage("");

    const { error } = await supabase.from("addresses").insert({
      user_id: user.id,
      ...addressForm,
    });

    if (error) {
      setAddressMessage(error.message);
      setAddressLoading(false);
    } else {
      setAddressForm({
        full_name: "",
        phone: "",
        address_line: "",
        city: "",
        state: "",
        pincode: "",
      });

      await loadAddresses();
      setAddressMessage("Address saved successfully.");
    }

    setAddressLoading(false);
  }

  // Save order in Supabase, then open WhatsApp.
  async function placeOrderOnWhatsApp() {
    if (orderLoading) return;

    if (!user) {
      setCartOpen(false);
      setAuthMode("login");
      setAuthMessage("Please log in before placing your order.");
      setAuthOpen(true);
      return;
    }

    if (cartItems.length === 0) {
      setAddressMessage("Your basket is empty.");
      return;
    }

    if (addresses.length === 0) {
      setAddressMessage("Please add a delivery address before ordering.");
      return;
    }

    const selectedAddress = addresses.find(
      (address) =>
        String(address.id) === String(selectedAddressId)
    );

    if (!selectedAddress) {
      setAddressMessage("Please select a delivery address.");
      return;
    }

    const orderPincode = String(selectedAddress.pincode || "").trim();

    if (!deliveryAreas[orderPincode]) {
      setAddressMessage(
        "Sorry! Farmcust currently delivers only to Gudur, Chennur, Nellatur and Manubolu."
      );
      return;
    }

    const orderItems = cartItems.map((item) => ({
      product_id: Number(item.id),
      product_name: item.name,
      quantity: Number(item.quantity),
      weight_grams: item.weightGrams,
      weight_label: item.weightLabel,
      unit_type: item.unitType,
      apple_size: item.unitType === "apple-size" ? item.appleSize : null,
      pomegranate_size:
        item.unitType === "pomegranate-size" ? item.appleSize : null,
      price: Number(item.unitPrice),
      line_total: Number(item.lineTotal),
    }));

    const invalidItem = orderItems.some(
      (item) =>
        !Number.isSafeInteger(item.product_id) ||
        !Number.isFinite(item.price) ||
        item.price < 0 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > MAX_PRODUCT_UNITS ||
        !Number.isFinite(item.line_total)
    );

    if (invalidItem) {
      setAddressMessage(
        "Some product details are invalid. Please refresh and try again."
      );
      return;
    }

    const orderSubtotal = orderItems.reduce(
      (sum, item) => sum + item.line_total,
      0
    );

    setOrderLoading(true);
    setAddressMessage("Checking your offers...");

    try {
      // Verify previous orders immediately before checkout.
      const {
        count: previousOrderCount,
        error: firstOrderError,
      } = await supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      if (firstOrderError) {
        throw new Error(
          "Could not verify your first-order offer. Please try again."
        );
      }

      const firstOrder = previousOrderCount === 0;

      const orderDiscount =
        orderSubtotal > DISCOUNT_MINIMUM
          ? Math.round(orderSubtotal * DISCOUNT_RATE * 100) / 100
          : 0;

      const deliveryCharge =
        firstOrder || orderSubtotal >= FREE_DELIVERY_MINIMUM
          ? 0
          : DELIVERY_CHARGE;

      const orderTotal =
        orderSubtotal - orderDiscount + deliveryCharge;

      setIsFirstOrder(firstOrder);
      setFirstOrderChecked(true);

      const deliveryAddress = [
        selectedAddress.address_line,
        selectedAddress.city,
        selectedAddress.state,
        selectedAddress.pincode,
      ]
        .filter(Boolean)
        .join(", ");

      // Open a blank window before saving to avoid popup blocking.
      const whatsappWindow = window.open("about:blank", "_blank");

      if (!whatsappWindow) {
        setAddressMessage(
          "Your browser blocked the WhatsApp window. Please allow pop-ups for this website and try again. Your order has not been saved."
        );
        return;
      }

      setAddressMessage("Saving your order...");

      const { data: savedOrder, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: user.id,
          full_name: selectedAddress.full_name,
          phone: selectedAddress.phone,
          address_line: selectedAddress.address_line,
          city: selectedAddress.city,
          state: selectedAddress.state,
          pincode: selectedAddress.pincode,
          total: orderTotal,
          status: "Placed",
          items: orderItems,
          payment_method: "COD",
          special_instructions: specialInstructions.trim(),
        })
        .select("id")
        .single();

      if (orderError) {
        whatsappWindow.close();
        throw orderError;
      }

      const rows = orderItems.map((item) => ({
        order_id: savedOrder.id,
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        price: item.price,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(rows);

      if (itemsError) {
        whatsappWindow.close();

        throw new Error(
          `Order #${savedOrder.id} was saved, but its product details could not be saved: ${itemsError.message}`
        );
      }

      const productList = orderItems
        .map(
          (item, index) =>
            `${index + 1}. ${item.product_name} - ${item.weight_label} = ₹${item.line_total.toFixed(2)}`
        )
        .join("\n");

      const message = `Hello Farmcust! I would like to place an order.

Order ID: ${savedOrder.id}

CUSTOMER DETAILS
Name: ${selectedAddress.full_name}
Phone: ${selectedAddress.phone}

DELIVERY ADDRESS
${deliveryAddress}

ORDER DETAILS
${productList}

Subtotal: ₹${orderSubtotal.toFixed(2)}
Discount: ${
        orderDiscount > 0
          ? `10% OFF (-₹${orderDiscount.toFixed(2)})`
          : "Not applicable"
      }
Delivery Charge: ${
        deliveryCharge === 0
          ? "FREE"
          : `₹${deliveryCharge.toFixed(2)}`
      }
Total Amount: ₹${orderTotal.toFixed(2)}

Payment Method: Cash on Delivery (COD)

SPECIAL INSTRUCTIONS & CUSTOMER FEEDBACK
${specialInstructions.trim() || "No special instructions provided."}

Thank you for choosing Farmcust!`;

      const whatsappUrl =
        "https://wa.me/916302995453?text=" +
        encodeURIComponent(message);

      whatsappWindow.location.href = whatsappUrl;

      setAddressMessage("");
      setCartOpen(false);
      setCart({});
      setSelectedWeights({});
      setSpecialInstructions("");
      setIsFirstOrder(false);

      showCartMessage(
        `Order #${savedOrder.id} saved! Please press Send in WhatsApp.`
      );
    } catch (error) {
      console.error("Order saving error:", error);

      setAddressMessage(
        `Could not complete checkout: ${error.message}`
      );
    } finally {
      setOrderLoading(false);
    }
  }

  return (
    <div className="farmcust">
      <header className="site-header">
        <div className="topbar page-width">
          <a className="wordmark" href="#home">
            FARMCUST
            <span>FRESH FROM FARM TO HOME</span>
          </a>

          <label className="search-field">
            <span>⌕</span>
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);

                if (event.target.value.trim()) {
                  setCategory("All");
                }
              }}
              placeholder="Search fruits, vegetables or dry fruits..."
            />
          </label>

          <div className="delivery-label">
            <span>⌖</span>
            <div>
              <small>DELIVERING TO</small>
              <strong>
                {deliveryPlace} <span>⌄</span>
              </strong>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="header-action track-header-button"
              onClick={() => {
                setTrackingError("");
                setTrackingResult(null);
                setTrackingOpen(true);
              }}
            >
              <span>📦</span>
              Track Order
            </button>

            {user ? (
              <>
                <button
                  className="header-action"
                  onClick={() => setAccountOpen(true)}
                >
                  <span>♙</span>
                  Account
                </button>

                <button
                  className="header-action logout-action"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <button
                className="header-action"
                onClick={() => {
                  setAuthMode("login");
                  setAuthMessage("");
                  setAuthOpen(true);
                }}
              >
                <span>♙</span>
                Account
              </button>
            )}

            <button
              className="header-action basket-action"
              onClick={() => setCartOpen(true)}
            >
              <span>
                ♧<i>{cartCount}</i>
              </span>
              View Cart
            </button>
          </div>
        </div>

        <div className="pincode-area page-width">
          <form onSubmit={checkPincode} className="pincode-form">
            <label htmlFor="delivery-pincode">
              Check delivery availability:
            </label>

            <input
              id="delivery-pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit PIN code"
              value={pincode}
              onChange={(event) =>
                setPincode(event.target.value.replace(/\D/g, ""))
              }
            />

            <button type="submit">Check</button>
          </form>

          {pincodeMessage && (
            <p className="pincode-message">{pincodeMessage}</p>
          )}
        </div>

        <nav className="category-nav page-width">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "nav-active" : ""}
              onClick={() => {
                setCategory(item);
                document
                  .getElementById("shop")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {item === "All" ? "All Products" : item}
            </button>
          ))}

          <span className="freshness-note">
            ♧ &nbsp;Freshness guaranteed
          </span>
        </nav>
      </header>

      {/* Farmcust promotional offers */}
      
      {/* Farmcust moving promotional offers */}
      <div className="farmcust-offer-banner">
        <div className="farmcust-offer-track">
          <span>🎉 FIRST ORDER? ENJOY FREE DELIVERY!</span>
          <span className="offer-separator">✦</span>
          <span>🚚 FREE DELIVERY ON ALL ORDERS ABOVE ₹99</span>
          <span className="offer-separator">✦</span>
          <span>🎁 GET 10% OFF ON ORDERS ABOVE ₹499</span>
          <span className="offer-separator">✦</span>

          {/* Repeat offers for seamless scrolling */}
          <span>🎉 FIRST ORDER? ENJOY FREE DELIVERY!</span>
          <span className="offer-separator">✦</span>
          <span>🚚 FREE DELIVERY ON ALL ORDERS ABOVE ₹99</span>
          <span className="offer-separator">✦</span>
          <span>🎁 GET 10% OFF ON ORDERS ABOVE ₹499</span>
          <span className="offer-separator">✦</span>
        </div>
      </div>


      <main id="home">
        {/* Premium Farmcust Hero Banner */}
        <section className="hero">
          <img
            className="hero-photo"
            src="/farmcust-hero-fruit.jpg"
            alt="Fresh seasonal fruits"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />

          <div className="hero-inner page-width">
            <div className="hero-copy">
              <h1>
                Nature's finest,
                <br />
                delivered fresh.
              </h1>

              <p>
                Extraordinary fruits, vegetables and dry fruits,
                selected with care and delivered to your door.
              </p>

              <button
                className="primary-button"
                onClick={() =>
                  document
                    .getElementById("shop")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Shop the season <span>→</span>
              </button>

              <div className="hero-promises">
                <span>
                  ♧ <small>Hand selected<br />for quality</small>
                </span>

                <span>
                  ♧ <small>Fresh delivery<br />to your doorstep</small>
                </span>

                <span>
                  ♡ <small>A healthier,<br />happier you</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="category-tiles page-width">
          {categoryTiles.map((tile) => (
            <button
              className="category-tile"
              key={tile.name}
              onClick={() => {
                setCategory(tile.name);
                document
                  .getElementById("shop")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <img
                src={tile.image}
                alt={tile.name}
                loading="lazy"
                decoding="async"
              />
              <span className="tile-shade" />
              <span className="tile-copy">
                <strong>{tile.name}</strong>
                <small>{tile.caption} →</small>
              </span>
            </button>
          ))}
        </section>

        <section
          className="products-section page-width"
          id="shop"
          ref={shopSectionRef}
        >
          <div className="section-title">
            <div>
              <span className="eyebrow">
                FRESH PICKS FOR EVERY DAY
              </span>

              <h2>
                {search.trim()
                  ? `Search results for "${search}"`
                  : category === "All"
                    ? "Our favourites"
                    : category}
              </h2>
            </div>

            <span className="result-count">
              {filteredProducts.length} products <span>→</span>
            </span>
          </div>

          {loading ? (
            <p className="empty-state">
              Gathering the freshest picks...
            </p>
          ) : (
            <div className="product-grid">
              {filteredProducts.map((product, index) => {
                const selectedUnits = selectedWeights[product.id] || 1;
                const currentUnits = cart[product.id] || 0;
                const unitType = getProductUnitType(product);
                const appleSize = selectedAppleSizes[product.id] || "Small";
                const displayedUnits = currentUnits || selectedUnits;
                const displayedPrice =
                  getProductUnitPrice(product, appleSize) * displayedUnits;

                return (
                  <article className="product-card" key={product.id}>
                    <div className="product-image-wrap">
                      <img
  src={product.image}
  alt={product.name}
  loading={index < 4 ? "eager" : "lazy"}
  decoding="async"
  fetchPriority={index === 0 ? "high" : "low"}
  width="480"
  height="360"
  onError={(event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = fallbackImage;
  }}
/>
                      <span className="fresh-tag">FRESH PICK</span>
                    </div>

                    <div className="product-details">
                      <div className="product-name-row">
                        <h3>{product.name}</h3>
                      </div>

                      <div className="product-weight-area">
                        {unitType === "apple-size" ||
                        unitType === "pomegranate-size" ? (
                          <>
                            <label htmlFor={`apple-size-${product.id}`}>
                              {unitType === "pomegranate-size"
                                ? "Choose pomegranate size"
                                : "Choose apple size"}
                            </label>

                            <select
                              id={`apple-size-${product.id}`}
                              value={appleSize}
                              disabled={currentUnits > 0}
                              onChange={(event) =>
                                setSelectedAppleSizes((previous) => ({
                                  ...previous,
                                  [product.id]: event.target.value,
                                }))
                              }
                            >
                              <option value="Small">Small</option>
                              <option value="Medium">Medium</option>
                              <option value="Large">Large</option>
                            </select>
                          </>
                        ) : (
                          <>
                            <label htmlFor={`weight-${product.id}`}>
                              {unitType === "pack"
                                ? "Choose packs"
                                : unitType === "box"
                                  ? "Choose boxes"
                                  : unitType === "piece"
                                    ? "Choose pieces"
                                    : "Choose weight"}
                            </label>

                            <select
                              id={`weight-${product.id}`}
                              value={selectedUnits}
                              disabled={currentUnits > 0}
                              onChange={(event) =>
                                setSelectedWeights((previous) => ({
                                  ...previous,
                                  [product.id]: Number(event.target.value),
                                }))
                              }
                            >
                              {unitType === "pack" ? (
                                <>
                                  <option value={1}>1 Pack</option>
                                  <option value={2}>2 Packs</option>
                                  <option value={3}>3 Packs</option>
                                </>
                              ) : unitType === "box" ? (
                                <>
                                  <option value={1}>1 Box</option>
                                  <option value={2}>2 Boxes</option>
                                  <option value={3}>3 Boxes</option>
                                </>
                              ) : unitType === "piece" ? (
                                <>
                                  <option value={1}>1 Piece</option>
                                  <option value={2}>2 Pieces</option>
                                  <option value={3}>3 Pieces</option>
                                </>
                              ) : (
                                <>
                                  <option value={1}>250 gm</option>
                                  <option value={2}>500 gm</option>
                                  <option value={4}>1 kg</option>
                                </>
                              )}
                            </select>
                          </>
                        )}
                      </div>

                      <div className="product-buy-row">
                        <strong>
                          ₹{displayedPrice.toFixed(2)}
                        </strong>

                        {currentUnits > 0 ? (
                          <div className="product-quantity">
                            <button
                              type="button"
                              onClick={() => removeFromCart(product.id)}
                            >
                              −
                            </button>

                            <span>
                              {formatProductQuantity(
                                product,
                                currentUnits,
                                appleSize
                              )}
                            </span>

                            <button
                              type="button"
                              disabled={currentUnits >= MAX_PRODUCT_UNITS}
                              onClick={() => addToCart(product.id)}
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Add ${product.name} to basket`}
                            onClick={() => addToCart(product.id)}
                          >
                            +
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}

              {filteredProducts.length === 0 && (
                <p className="empty-state">
                  No products found. Try another search.
                </p>
              )}
            </div>
          )}
        </section>

        <AdminPanel
          user={user}
          onProductsChanged={() =>
            setProductRefresh((previous) => previous + 1)
          }
        />

        <section className="promise-strip page-width">
          <div>
            <span>♧</span>
            <strong>Farm fresh</strong>
            <small>Carefully selected produce</small>
          </div>

          <div>
            <span>↗</span>
            <strong>Fresh delivery</strong>
            <small>At your doorstep</small>
          </div>

          <div>
            <span>♡</span>
            <strong>Quality first</strong>
            <small>Goodness in every order</small>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="page-width footer-inner">
          <div>
            <a className="wordmark footer-wordmark" href="#home">
              FARMCUST
              <span>FRESH FROM FARM TO HOME</span>
            </a>
            <p>Everyday goodness, delivered fresh.</p>
          </div>

          <small>© 2026 Farmcust. All rights reserved.</small>
          <small>Supabase: {connection}</small>
        </div>
      </footer>

      {cartCount > 0 && !cartOpen && (
        <div className="floating-cart-bar">
          <button
            type="button"
            className="floating-cart-button"
            onClick={() => setCartOpen(true)}
          >
            <span>Go to Cart</span>
            <span>
              {cartCount} products · ₹{total.toFixed(2)} →
            </span>
          </button>
        </div>
      )}

      {cartMessage && (
        <div className="toast-message">
          ✓ &nbsp;{cartMessage}
        </div>
      )}

      {/* Track Order popup */}
      {trackingOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setTrackingOpen(false)}
        >
          <section
            className="modal-card tracking-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setTrackingOpen(false)}
            >
              ×
            </button>

            <span className="eyebrow">YOUR FARMCUST ORDER</span>
            <h2>Track your delivery</h2>

            <p className="modal-intro">
              Enter your order ID and registered mobile number.
            </p>

            <form onSubmit={trackOrder} className="tracking-form">
              <input
                type="text"
                placeholder="Enter your Order ID"
                value={trackingOrderId}
                onChange={(event) =>
                  setTrackingOrderId(event.target.value)
                }
                required
              />

              <input
                type="tel"
                placeholder="Registered mobile number"
                value={trackingPhone}
                onChange={(event) =>
                  setTrackingPhone(event.target.value)
                }
                required
              />

              <button
                type="submit"
                className="primary-button"
                disabled={trackingLoading}
              >
                {trackingLoading ? "Checking..." : "Track My Order"}
              </button>
            </form>

            {trackingError && (
              <p className="form-message">{trackingError}</p>
            )}

            <TrackingTimeline result={trackingResult} />
          </section>
        </div>
      )}

      {/* Password recovery screen */}
      {recoveryMode && (
        <div className="modal-backdrop">
          <section className="modal-card">
            <span className="eyebrow">FARMCUST ACCOUNT</span>

            <h2>Set a new password</h2>

            <p className="modal-intro">
              Enter your new password below.
            </p>

            <form
              onSubmit={handlePasswordReset}
              className="modal-form"
            >
              <div className="password-field">
                <input
                  type={showNewPassword ? "text" : "password"}
                  placeholder="New password (minimum 6 characters)"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowNewPassword((previous) => !previous)
                  }
                  aria-label={
                    showNewPassword ? "Hide password" : "Show password"
                  }
                >
                  {showNewPassword ? "◎" : "◉"}
                </button>
              </div>

              <div className="password-field">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword((previous) => !previous)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide password"
                      : "Show password"
                  }
                >
                  {showConfirmPassword ? "◎" : "◉"}
                </button>
              </div>

              <button
                type="submit"
                className="primary-button form-submit"
                disabled={recoveryLoading}
              >
                {recoveryLoading ? "Updating..." : "Update Password"}
              </button>
            </form>

            {recoveryMessage && (
              <p className="form-message">{recoveryMessage}</p>
            )}
          </section>
        </div>
      )}

      {/* Login and signup popup */}
      {authOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setAuthOpen(false)}
        >
          <section
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setAuthOpen(false)}
            >
              ×
            </button>

            <span className="eyebrow">WELCOME TO FARMCUST</span>

            <h2>
              {authMode === "login"
                ? "Welcome back"
                : "Create your account"}
            </h2>

            <p className="modal-intro">
              Sign in for a fresher, simpler way to shop.
            </p>

            <form onSubmit={handleAuthSubmit} className="modal-form">
              {authMode === "signup" && (
                <input
                  placeholder="Full name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  required
                />
              )}

              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <div className="password-field">
                <input
                  type={showAuthPassword ? "text" : "password"}
                  placeholder="Password (minimum 6 characters)"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowAuthPassword((previous) => !previous)
                  }
                  aria-label={
                    showAuthPassword ? "Hide password" : "Show password"
                  }
                >
                  {showAuthPassword ? "◎" : "◉"}
                </button>
              </div>

              {authMode === "login" && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={authLoading}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "8px 0",
                    marginTop: "2px",
                    background: "transparent",
                    border: "none",
                    color: "#238636",
                    fontSize: "14px",
                    fontWeight: "600",
                    textAlign: "right",
                    cursor: "pointer",
                  }}
                >
                  Forgot Password?
                </button>
              )}

              <button
                className="primary-button form-submit"
                disabled={authLoading}
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "login"
                    ? "Login"
                    : "Create account"}
              </button>
            </form>

            {authMessage && (
              <p className="form-message">{authMessage}</p>
            )}

            <p className="switch-auth">
              {authMode === "login"
                ? "New to Farmcust?"
                : "Already have an account?"}

              <button
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "signup" : "login"
                  );
                  setAuthMessage("");
                  setPassword("");
                  setShowAuthPassword(false);
                }}
              >
                {authMode === "login"
                  ? "Create account"
                  : "Login"}
              </button>
            </p>
          </section>
        </div>
      )}

      {/* My Account popup */}
      {accountOpen && user && (
        <div
          className="modal-backdrop"
          onClick={() => setAccountOpen(false)}
        >
          <section
            className="modal-card account-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setAccountOpen(false)}
            >
              ×
            </button>

            <span className="eyebrow">YOUR FARMCUST</span>
            <h2>My account</h2>

            <div className="account-info">
              <strong>
                {user.user_metadata?.full_name || "Farmcust Customer"}
              </strong>
              <span>{user.email}</span>
            </div>

            <div className="order-history">
              <h3>My Orders</h3>

              <button
                type="button"
                className="text-button"
                onClick={loadOrderHistory}
                disabled={orderHistoryLoading}
              >
                {orderHistoryLoading ? "Refreshing..." : "Refresh orders"}
              </button>

              {orderHistoryLoading && (
                <p>Loading your orders...</p>
              )}

              {orderHistoryMessage && (
                <p className="form-message">
                  {orderHistoryMessage}
                </p>
              )}

              {!orderHistoryLoading &&
                !orderHistoryMessage &&
                orderHistory.length === 0 && (
                  <p className="muted-copy">
                    You haven't placed any orders yet.
                  </p>
                )}

              {orderHistory.map((order) => {
                const items = Array.isArray(order.items)
                  ? order.items
                  : [];

                return (
                  <div className="saved-address" key={order.id}>
                    <strong>Order #{order.id}</strong>

                    <span>
                      Date:{" "}
                      {order.created_at
                        ? new Date(order.created_at).toLocaleString("en-IN")
                        : "Not available"}
                    </span>

                    <span>
                      Status: <strong>{order.status}</strong>
                    </span>

                    <span>
                      Payment: {order.payment_method || "COD"}
                    </span>

                    <div>
                      <strong>Products:</strong>

                      {items.length > 0 ? (
                        items.map((item, index) => {
                          const weightLabel =
                            item.weight_label ||
                            (item.weight_grams
                              ? formatWeight(item.weight_grams / 250)
                              : item.unit_type === "pack"
                                ? `${item.quantity} ${item.quantity === 1 ? "Pack" : "Packs"}`
                                : formatWeight(item.quantity));

                          const lineTotal =
                            item.line_total !== undefined
                              ? Number(item.line_total)
                              : Number(item.price) *
                                Number(item.quantity);

                          return (
                            <p key={`${item.product_name}-${index}`}>
                              {item.product_name} — {weightLabel} — ₹
                              {lineTotal.toFixed(2)}
                            </p>
                          );
                        })
                      ) : (
                        <p>Product details are unavailable.</p>
                      )}
                    </div>

                    <strong>
                      Total: ₹{Number(order.total).toFixed(2)}
                    </strong>
                  </div>
                );
              })}
            </div>

            <h3>Saved delivery addresses</h3>

            {addressLoading && <p>Loading addresses...</p>}

            {addresses.map((address) => (
              <div className="saved-address" key={address.id}>
                <strong>{address.full_name}</strong>
                <span>{address.phone}</span>
                <span>{address.address_line}</span>
                <span>
                  {address.city}, {address.state} - {address.pincode}
                </span>
              </div>
            ))}

            {!addressLoading && addresses.length === 0 && (
              <p className="muted-copy">
                You haven't saved an address yet.
              </p>
            )}

            <form className="address-form" onSubmit={saveAddress}>
              <h3>Add a delivery address</h3>

              <input
                placeholder="Full name"
                value={addressForm.full_name}
                onChange={(event) =>
                  setAddressForm({
                    ...addressForm,
                    full_name: event.target.value,
                  })
                }
                required
              />

              <input
                placeholder="Phone number"
                value={addressForm.phone}
                onChange={(event) =>
                  setAddressForm({
                    ...addressForm,
                    phone: event.target.value,
                  })
                }
                required
              />

              <input
                placeholder="House / street address"
                value={addressForm.address_line}
                onChange={(event) =>
                  setAddressForm({
                    ...addressForm,
                    address_line: event.target.value,
                  })
                }
                required
              />

              <div className="address-fields">
                <input
                  placeholder="City"
                  value={addressForm.city}
                  onChange={(event) =>
                    setAddressForm({
                      ...addressForm,
                      city: event.target.value,
                    })
                  }
                  required
                />

                <input
                  placeholder="State"
                  value={addressForm.state}
                  onChange={(event) =>
                    setAddressForm({
                      ...addressForm,
                      state: event.target.value,
                    })
                  }
                  required
                />
              </div>

              <input
                placeholder="PIN code"
                value={addressForm.pincode}
                onChange={(event) =>
                  setAddressForm({
                    ...addressForm,
                    pincode: event.target.value.replace(/\D/g, "").slice(0, 6),
                  })
                }
                inputMode="numeric"
                maxLength={6}
                required
              />

              <button
                className="primary-button form-submit"
                disabled={addressLoading}
              >
                {addressLoading ? "Saving..." : "Save address"}
              </button>
            </form>

            {addressMessage && (
              <p className="form-message">{addressMessage}</p>
            )}

            <button className="text-button" onClick={handleLogout}>
              Log out
            </button>
          </section>
        </div>
      )}

      {/* Shopping basket */}
      {cartOpen && (
        <div
          className="modal-backdrop cart-backdrop"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="basket-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="drawer-heading">
              <div>
                <span className="eyebrow">YOUR SELECTION</span>
                <h2>Your basket ({cartCount})</h2>
              </div>

              <button
                className="modal-close inline-close"
                onClick={() => setCartOpen(false)}
              >
                ×
              </button>
            </div>

            {cartItems.length === 0 ? (
              <p className="empty-state">
                Your basket is empty. Let's find something fresh.
              </p>
            ) : (
              <>
                <div className="basket-items">
                  {cartItems.map((item) => (
                    <div className="basket-item" key={item.id}>
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        fetchPriority="low"
                        width="90"
                        height="90"
                      />

                      <div className="basket-item-info">
                        <strong>{item.name}</strong>

                        <span>
                          {item.weightLabel} · ₹{item.lineTotal.toFixed(2)}
                        </span>

                        <div className="quantity-control">
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                          >
                            −
                          </button>

                          <span>{item.weightLabel}</span>

                          <button
                            type="button"
                            disabled={item.quantity >= MAX_PRODUCT_UNITS}
                            onClick={() => addToCart(item.id)}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <strong>
                        ₹{item.lineTotal.toFixed(2)}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="basket-total">
                  <span>Subtotal</span>
                  <strong>₹{total.toFixed(2)}</strong>
                </div>

                {discount > 0 && (
                  <div className="basket-shipping-row">
                    <span>10% discount</span>
                    <strong style={{ color: "#238636" }}>
                      -₹{discount.toFixed(2)}
                    </strong>
                  </div>
                )}

                <div className="basket-shipping-row">
                  <span>Delivery charge</span>
                  <strong>
                    {shippingCharge === 0
                      ? "FREE"
                      : `₹${shippingCharge.toFixed(2)}`}
                  </strong>
                </div>

                {!firstOrderChecked && user && total > 0 && total < 99 && (
                  <p className="free-delivery-hint">
                    Checking your first-order free delivery offer...
                  </p>
                )}

                {firstOrderChecked && isFirstOrder && total > 0 && (
                  <p className="free-delivery-success">
                    🎉 Your first order qualifies for FREE delivery!
                  </p>
                )}

                {total > 0 &&
                  total < 99 &&
                  firstOrderChecked &&
                  !isFirstOrder && (
                    <p className="free-delivery-hint">
                      Add ₹{(99 - total).toFixed(2)} more to get free delivery!
                    </p>
                  )}

                {total >= 99 && (
                  <p className="free-delivery-success">
                    🎉 Great! Your order qualifies for FREE delivery.
                  </p>
                )}

                {total > DISCOUNT_MINIMUM && (
                  <p className="free-delivery-success">
                    🎁 Congratulations! You saved ₹{discount.toFixed(2)} with your 10% discount.
                  </p>
                )}

                <div className="basket-total basket-grand-total">
                  <span>Total</span>
                  <strong>₹{grandTotal.toFixed(2)}</strong>
                </div>

                <div className="checkout-address">
                  <h3>Delivery address</h3>

                  {!user ? (
                    <p>Please log in to select your delivery address.</p>
                  ) : addressLoading ? (
                    <p>Loading your saved addresses...</p>
                  ) : addresses.length === 0 ? (
                    <>
                      <p>
                        You don't have a saved delivery address yet.
                      </p>

                      <button
                        type="button"
                        className="text-button"
                        onClick={() => {
                          setCartOpen(false);
                          setAccountOpen(true);
                          setAddressMessage(
                            "Please add a delivery address before ordering."
                          );
                        }}
                      >
                        + Add delivery address
                      </button>
                    </>
                  ) : (
                    <>
                      <label htmlFor="checkout-address-select">
                        Choose your saved address:
                      </label>

                      <select
                        id="checkout-address-select"
                        className="checkout-address-select"
                        value={selectedAddressId}
                        onChange={(event) =>
                          setSelectedAddressId(event.target.value)
                        }
                      >
                        <option value="">
                          Select a delivery address
                        </option>

                        {addresses.map((address) => (
                          <option
                            key={address.id}
                            value={String(address.id)}
                          >
                            {address.full_name} - {address.city}
                          </option>
                        ))}
                      </select>

                      {addresses.find(
                        (address) =>
                          String(address.id) ===
                          String(selectedAddressId)
                      ) && (
                        <div className="selected-address-details">
                          {(() => {
                            const address = addresses.find(
                              (item) =>
                                String(item.id) ===
                                String(selectedAddressId)
                            );

                            return (
                              <>
                                <strong>{address.full_name}</strong>
                                <span>{address.phone}</span>
                                <span>{address.address_line}</span>
                                <span>
                                  {address.city}, {address.state} -{" "}
                                  {address.pincode}
                                </span>
                              </>
                            );
                          })()}
                        </div>
                      )}

                      <button
                        type="button"
                        className="text-button"
                        onClick={() => {
                          setCartOpen(false);
                          setAccountOpen(true);
                        }}
                      >
                        + Manage or add addresses
                      </button>
                    </>
                  )}

                  {addressMessage && (
                    <p className="form-message">{addressMessage}</p>
                  )}
                </div>

                {/* Customer feedback section */}
                <div className="checkout-address">
                  <h3>Special Instructions & Feedback</h3>

                  <p>
                    Have any preferences or suggestions? Let us know!
                  </p>

                  <textarea
                    value={specialInstructions}
                    onChange={(event) =>
                      setSpecialInstructions(
                        event.target.value.slice(0, 300)
                      )
                    }
                    maxLength={300}
                    rows={4}
                    placeholder="Example: Please send fresh, slightly raw bananas. Please call before delivery..."
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "12px",
                      border: "1px solid #dce5de",
                      borderRadius: "8px",
                      resize: "vertical",
                      font: "inherit",
                      minHeight: "100px",
                    }}
                  />

                  <small style={{ color: "#718078" }}>
                    {specialInstructions.length}/300 characters · Optional
                  </small>
                </div>

                <div className="checkout-payment checkout-payment-options">
                  <span className="checkout-payment-heading">
                    Payment method
                  </span>
                  <div className="payment-option">
                    <span>Cash on Delivery (COD)</span>
                  </div>
                </div>

                <button
                  className="primary-button checkout-button"
                  onClick={placeOrderOnWhatsApp}
                  disabled={addressLoading || orderLoading}
                >
                  {orderLoading
                    ? "Saving your order..."
                    : "Place Order on WhatsApp →"}
                </button>

                <p className="checkout-note">
                  Your order will first be saved in Farmcust.
                  WhatsApp will then open with your order details.
                  Please press Send in WhatsApp to submit your order.
                  Payment method: Cash on Delivery (COD).
                </p>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default App;
