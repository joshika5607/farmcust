
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const emptyProduct = {
  name: "",
  category: "Fruits",
  price: "",
  image_url: "",
  description: "",
  stock: "0",
  unitPrice: "",
  smallPrice: "",
  mediumPrice: "",
  largePrice: "",
};

const statuses = [
  "Placed",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
];

const fallbackImage =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?w=900";

const adminImages = {
  apple: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=900",
  banana: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=900",
  mango: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=900",
  orange: "https://images.unsplash.com/photo-1547514701-42782101795e?w=900",
  grapes: "https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=900",
  potato: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=900",
  tomato: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=900",
};

const cardStyle = {
  background: "#ffffff",
  border: "1px solid #e5ebe6",
  borderRadius: "14px",
  padding: "20px",
};

const buttonStyle = {
  border: "none",
  borderRadius: "8px",
  padding: "10px 16px",
  background: "#176b43",
  color: "#ffffff",
  fontWeight: 600,
  cursor: "pointer",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 12px",
  border: "1px solid #dce5de",
  borderRadius: "8px",
  background: "#ffffff",
  fontSize: "14px",
  marginTop: "6px",
};

function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// COMPRESS IMAGE TO WEBP BEFORE UPLOADING
// Smaller images help product photos load faster.
function compressImageToWebP(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      try {
        const maxDimension = 800;

        const scale = Math.min(
          1,
          maxDimension / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Could not process this image."));
          return;
        }

        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);

            if (!blob) {
              reject(new Error("Image compression failed."));
              return;
            }

            const compressedFile = new File(
              [blob],
              `${file.name.replace(/\.[^.]+$/, "")}.webp`,
              { type: "image/webp" }
            );

            resolve(compressedFile);
          },
          "image/webp",
          0.65
        );
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        reject(error);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);

      reject(
        new Error(
          "Could not read this image. Please try a JPG, PNG or WebP file."
        )
      );
    };

    image.src = objectUrl;
  });
}

// PRODUCT PRICE TYPE
// PRODUCT PRICE TYPE
function getAdminPriceType(name) {
  const product = (name || "").toLowerCase().trim();

  if (product.includes("custard apple")) return "weight";
  if (product.includes("pineapple")) return "weight";
  if (product.includes("pomegranate")) return "pomegranate-size";
  if (product.includes("apple")) return "apple";

  // Leafy vegetables sold in packs.
  if (
    product.includes("spinach") ||
    product.includes("mint") ||
    product.includes("coriander") ||
    product.includes("corindor") ||
    product.includes("curry leaf") ||
    product.includes("curry leaves") ||
    product.includes("cilantro") ||
    product.includes("gongura")
  ) {
    return "pack";
  }

  if (
    product.includes("avocado") ||
    product.includes("kiwi") ||
    product.includes("strawberr")
  ) {
    return "box";
  }

  if (product.includes("banana")) return "piece";

  return "weight";
}

// PRODUCT IMAGE
function getProductImage(product) {
  if (product.image_url?.startsWith("https://")) {
    return product.image_url;
  }

  const name = (product.name || "").toLowerCase();

  const match = Object.keys(adminImages).find((key) =>
    name.includes(key)
  );

  return match ? adminImages[match] : fallbackImage;
}

// ORDER STATUS COLOR
function getStatusColor(status) {
  const colors = {
    Placed: "#64748b",
    Confirmed: "#2563eb",
    Preparing: "#b7791f",
    "Out for Delivery": "#7c3aed",
    Delivered: "#16834a",
  };

  return colors[status] || "#64748b";
}

function AdminPanel({ user, onProductsChanged }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [form, setForm] = useState({ ...emptyProduct });
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const [message, setMessage] = useState("");
  const [orderMessage, setOrderMessage] = useState("");

  const [searchOrder, setSearchOrder] = useState("");
  const [searchProduct, setSearchProduct] = useState("");

  // CHECK ADMIN ACCESS
  useEffect(() => {
    let active = true;

    async function checkAdmin() {
      if (!user) {
        if (active) {
          setIsAdmin(false);
          setCheckingAdmin(false);
        }
        return;
      }

      setCheckingAdmin(true);

      const { data, error } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        setMessage("Admin permission error: " + error.message);
        setIsAdmin(false);
      } else {
        setIsAdmin(!!data);
      }

      setCheckingAdmin(false);
    }

    checkAdmin();

    return () => {
      active = false;
    };
  }, [user]);

  // LOAD PRODUCTS
  async function loadProducts() {
    setProductsLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      setMessage("Could not load products: " + error.message);
    } else {
      setProducts(data || []);
      setMessage("");
    }

    setProductsLoading(false);
  }

  // LOAD ORDERS
  async function loadOrders() {
    setOrdersLoading(true);
    setOrderMessage("");

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      setOrderMessage("Could not load orders: " + error.message);
    } else {
      setOrders(data || []);
    }

    setOrdersLoading(false);
  }

  useEffect(() => {
    if (isAdmin) {
      loadProducts();
      loadOrders();
    }
  }, [isAdmin]);

  // UPDATE FORM FIELDS
  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // COMPRESS AND UPLOAD PRODUCT IMAGE
  async function handleImageUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Please select a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setMessage("Please select an image smaller than 15 MB.");
      event.target.value = "";
      return;
    }

    setImageUploading(true);
    setMessage("Compressing your image...");

    try {
      const compressedFile = await compressImageToWebP(file);

      const fileName =
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const filePath = `products/${fileName}.webp`;

      setMessage("Uploading optimized image...");

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, compressedFile, {
          contentType: "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      if (!data?.publicUrl) {
        throw new Error("Could not get the uploaded image URL.");
      }

      setForm((previous) => ({
        ...previous,
        image_url: data.publicUrl,
      }));

      const originalKB = (file.size / 1024).toFixed(1);
      const compressedKB = (compressedFile.size / 1024).toFixed(1);

      setMessage(
        `Image uploaded successfully! ${originalKB} KB → ${compressedKB} KB.`
      );
    } catch (error) {
      console.error("Product image upload error:", error);

      setMessage(
        "Image upload failed: " +
          (error.message || "Please try again.")
      );
    } finally {
      setImageUploading(false);
      event.target.value = "";
    }
  }

  // EDIT PRODUCT
  function startEditing(product) {
    setEditingId(product.id);

    const unitPrices = product.unit_prices || {};
    const priceType = getAdminPriceType(product.name);
    const oldPrice = Number(product.price) || 0;

    setForm({
      name: product.name || "",
      category: product.category || "Fruits",
      price: String(product.price ?? ""),
      image_url: product.image_url || "",
      description: product.description || "",
      stock: String(product.stock ?? 0),

      unitPrice: String(
        unitPrices.pack ??
        unitPrices.box ??
        unitPrices.piece ??
        (
          priceType === "pack" ||
          priceType === "box" ||
          priceType === "piece"
            ? oldPrice
            : ""
        )
      ),

      smallPrice: String(
        unitPrices.Small ??
        (priceType === "pomegranate-size" ? oldPrice : 160)
      ),

      mediumPrice: String(
        unitPrices.Medium ??
        (priceType === "pomegranate-size" ? oldPrice : 200)
      ),

      largePrice: String(
        unitPrices.Large ??
        (priceType === "pomegranate-size" ? oldPrice : 260)
      ),
    });

    setMessage("");

    document
      .getElementById("farmcust-admin-form")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  // RESET FORM
  function resetForm() {
    setForm({ ...emptyProduct });
    setEditingId(null);
  }

  // SAVE PRODUCT
  async function saveProduct(event) {
    event.preventDefault();

    if (imageUploading) {
      setMessage("Please wait until the image upload finishes.");
      return;
    }

    if (!form.name.trim()) {
      setMessage("Please enter a product name.");
      return;
    }

    const priceType = getAdminPriceType(form.name);

    let pricesToValidate = [];

    if (
      priceType === "apple" ||
      priceType === "pomegranate-size"
    ) {
      pricesToValidate = [
        form.smallPrice,
        form.mediumPrice,
        form.largePrice,
      ];
    } else if (priceType === "weight") {
      pricesToValidate = [form.price];
    } else {
      pricesToValidate = [form.unitPrice];
    }

    if (
      pricesToValidate.some(
        (value) =>
          value === "" ||
          !Number.isFinite(Number(value)) ||
          Number(value) < 0
      )
    ) {
      setMessage("Please enter valid prices for all price options.");
      return;
    }

    if (
      form.stock === "" ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      setMessage("Please enter a valid stock quantity.");
      return;
    }

    if (
      form.image_url.trim() &&
      !/^https?:\/\/\S+$/i.test(form.image_url.trim())
    ) {
      setMessage("Please enter a valid image URL.");
      return;
    }

    setLoading(true);
    setMessage("");

    let savedPrice = Number(form.price);
    let unitPrices = {};

    if (
      priceType === "apple" ||
      priceType === "pomegranate-size"
    ) {
      savedPrice = Number(form.smallPrice);

      unitPrices = {
        Small: Number(form.smallPrice),
        Medium: Number(form.mediumPrice),
        Large: Number(form.largePrice),
      };
    } else if (
      priceType === "pack" ||
      priceType === "box" ||
      priceType === "piece"
    ) {
      savedPrice = Number(form.unitPrice);

      unitPrices = {
        [priceType]: Number(form.unitPrice),
      };
    }

    const productData = {
      name: form.name.trim(),
      category: form.category,
      price: savedPrice,
      unit_prices: unitPrices,
      image_url: form.image_url.trim() || null,
      description: form.description.trim() || null,
      stock: Number(form.stock),
    };

    const result =
      editingId !== null
        ? await supabase
            .from("products")
            .update(productData)
            .eq("id", editingId)
        : await supabase
            .from("products")
            .insert(productData);

    if (result.error) {
      setMessage("Could not save product: " + result.error.message);
    } else {
      setMessage(
        editingId !== null
          ? "Product updated successfully!"
          : "Product added successfully!"
      );

      resetForm();

      await loadProducts();
      onProductsChanged?.();
    }

    setLoading(false);
  }

  // DELETE PRODUCT
  async function deleteProduct(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    setMessage("");

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("Could not delete product: " + error.message);
    } else {
      setMessage("Product deleted successfully!");

      await loadProducts();
      onProductsChanged?.();

      if (editingId === id) {
        resetForm();
      }
    }
  }

  // UPDATE ORDER STATUS
  async function updateOrderStatus(orderId, newStatus) {
    setUpdatingOrderId(orderId);
    setOrderMessage("");

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      setOrderMessage("Could not update status: " + error.message);
    } else {
      setOrderMessage(`Order #${orderId} updated successfully.`);
      await loadOrders();
    }

    setUpdatingOrderId(null);
  }

  if (checkingAdmin) {
    return (
      <section className="admin-panel page-width">
        Checking admin access...
      </section>
    );
  }

  if (!isAdmin) return null;

  const pendingOrders = orders.filter(
    (order) => order.status !== "Delivered"
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  // FILTER ORDERS
  const normalizedOrderSearch = normalizeSearch(searchOrder);

  const filteredOrders = orders.filter((order) => {
    return (
      String(order.id).toLowerCase().includes(normalizedOrderSearch) ||
      normalizeSearch(order.full_name).includes(normalizedOrderSearch) ||
      String(order.phone || "").includes(normalizedOrderSearch)
    );
  });

  // FILTER PRODUCTS
  const normalizedProductSearch = normalizeSearch(searchProduct);

  const filteredProducts = products.filter((product) => {
    if (!normalizedProductSearch) return true;

    const name = normalizeSearch(product.name);
    const category = normalizeSearch(product.category);
    const description = normalizeSearch(product.description);

    return (
      name.includes(normalizedProductSearch) ||
      category.includes(normalizedProductSearch) ||
      description.includes(normalizedProductSearch)
    );
  });

  const currentPriceType = getAdminPriceType(form.name);

  return (
    <section
      id="farmcust-admin"
      className="admin-panel page-width"
      style={{
        background: "#f7faf7",
        padding: "28px",
        borderRadius: "18px",
        marginTop: "35px",
        marginBottom: "40px",
        color: "#20352a",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px",
          marginBottom: "25px",
        }}
      >
        <div>
          <span
            style={{
              color: "#16834a",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "1.5px",
            }}
          >
            FARMCUST MANAGEMENT
          </span>

          <h2 style={{ margin: "7px 0", fontSize: "28px" }}>
            Admin Dashboard
          </h2>

          <p style={{ margin: 0, color: "#718078" }}>
            Manage your store, products and customer orders.
          </p>
        </div>

        <button
          type="button"
          style={buttonStyle}
          onClick={() => {
            loadOrders();
            loadProducts();
          }}
        >
          ↻ Refresh Dashboard
        </button>
      </div>

      {/* OVERVIEW CARDS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "14px",
          marginBottom: "30px",
        }}
      >
        {[
          { label: "Total Products", value: products.length, icon: "📦" },
          { label: "Total Orders", value: orders.length, icon: "🛒" },
          { label: "Active Orders", value: pendingOrders, icon: "🚚" },
          { label: "Delivered", value: deliveredOrders, icon: "✓" },
        ].map((item) => (
          <div
            key={item.label}
            style={{
              ...cardStyle,
              display: "flex",
              alignItems: "center",
              gap: "13px",
            }}
          >
            <div style={{ fontSize: "25px" }}>{item.icon}</div>

            <div>
              <div
                style={{
                  color: "#718078",
                  fontSize: "13px",
                  marginBottom: "5px",
                }}
              >
                {item.label}
              </div>

              <strong style={{ fontSize: "25px" }}>
                {item.value}
              </strong>
            </div>
          </div>
        ))}
      </div>

      {/* CUSTOMER ORDERS */}
      <div style={{ ...cardStyle, marginBottom: "25px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "18px",
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 5px", fontSize: "20px" }}>
              Customer Orders
            </h3>

            <p style={{ margin: 0, color: "#718078", fontSize: "13px" }}>
              View orders and update delivery status.
            </p>
          </div>

          <button
            type="button"
            style={buttonStyle}
            onClick={loadOrders}
            disabled={ordersLoading}
          >
            {ordersLoading ? "Loading..." : "Refresh Orders"}
          </button>
        </div>

        <input
          style={{ ...inputStyle, marginBottom: "18px" }}
          placeholder="Search by order ID, customer name or phone..."
          value={searchOrder}
          onChange={(event) => setSearchOrder(event.target.value)}
        />

        {orderMessage && (
          <p style={{ color: "#176b43", fontSize: "14px" }}>
            {orderMessage}
          </p>
        )}

        {ordersLoading && orders.length === 0 && (
          <p>Loading orders...</p>
        )}

        {filteredOrders.length === 0 && !ordersLoading && (
          <p style={{ color: "#718078" }}>
            No matching orders found.
          </p>
        )}

        <div style={{ display: "grid", gap: "13px" }}>
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              style={{
                border: "1px solid #e5ebe6",
                borderRadius: "12px",
                padding: "16px",
                background: "#fbfdfb",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px",
                  marginBottom: "12px",
                }}
              >
                <div>
                  <strong>Order #{order.id}</strong>

                  <div
                    style={{
                      color: "#718078",
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  >
                    {order.full_name || "Customer"}
                  </div>
                </div>

                <span
                  style={{
                    color: getStatusColor(order.status),
                    background: "#f0f5f1",
                    borderRadius: "20px",
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: 700,
                    height: "fit-content",
                  }}
                >
                  {order.status || "Placed"}
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: "10px",
                  fontSize: "13px",
                  color: "#64736a",
                  marginBottom: "14px",
                }}
              >
                <div>
                  <strong>Phone</strong>
                  <div>{order.phone || "Not available"}</div>
                </div>

                <div>
                  <strong>Order Amount</strong>
                  <div>
                    ₹{Number(order.total || 0).toFixed(2)}
                  </div>
                </div>

                <div>
                  <strong>Payment</strong>
                  <div>{order.payment_method || "Not available"}</div>
                </div>

                <div>
                  <strong>Address</strong>
                  <div>
                    {[
                      order.address_line,
                      order.city,
                      order.state,
                      order.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Not available"}
                  </div>
                </div>
              </div>

              {/* CUSTOMER INSTRUCTIONS AND FEEDBACK */}
              <div
                style={{
                  background: "#f0f7f1",
                  border: "1px solid #dce9de",
                  borderRadius: "10px",
                  padding: "12px",
                  marginBottom: "14px",
                }}
              >
                <strong style={{ fontSize: "13px" }}>
                  Customer Instructions & Feedback
                </strong>

                <p
                  style={{
                    margin: "7px 0 0",
                    fontSize: "13px",
                    color: "#52645a",
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                  }}
                >
                  {order.special_instructions?.trim() ||
                    "No special instructions provided."}
                </p>
              </div>

              <label
                style={{
                  display: "block",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                Update order status

                <select
                  style={inputStyle}
                  value={
                    statuses.includes(order.status)
                      ? order.status
                      : "Placed"
                  }
                  disabled={updatingOrderId === order.id}
                  onChange={(event) =>
                    updateOrderStatus(order.id, event.target.value)
                  }
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              {updatingOrderId === order.id && (
                <p style={{ fontSize: "12px", color: "#718078" }}>
                  Updating order...
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ADD / EDIT PRODUCT */}
      <div
        id="farmcust-admin-form"
        style={{
          ...cardStyle,
          marginBottom: "25px",
          scrollMarginTop: "25px",
        }}
      >
        <h3 style={{ marginTop: 0, fontSize: "20px" }}>
          {editingId !== null ? "Edit Product" : "Add New Product"}
        </h3>

        <form
          onSubmit={saveProduct}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "15px",
          }}
        >
          <label>
            Product Name

            <input
              style={inputStyle}
              name="name"
              value={form.name}
              onChange={updateField}
              placeholder="Fresh Apple"
              required
            />
          </label>

          <label>
            Category

            <select
              style={inputStyle}
              name="category"
              value={form.category}
              onChange={updateField}
            >
              <option value="Fruits">Fruits</option>
              <option value="Vegetables">Vegetables</option>
              <option value="Dry Fruits">Dry Fruits</option>
            </select>
          </label>

          {/* APPLE AND POMEGRANATE SIZE PRICES */}
          {(currentPriceType === "apple" ||
            currentPriceType === "pomegranate-size") && (
            <>
              <label>
                {currentPriceType === "pomegranate-size"
                  ? "Small Pomegranate Price (₹)"
                  : "Small Apple Price (₹)"}

                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.smallPrice}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      smallPrice: event.target.value,
                    }))
                  }
                  placeholder="160"
                  required
                />
              </label>

              <label>
                {currentPriceType === "pomegranate-size"
                  ? "Medium Pomegranate Price (₹)"
                  : "Medium Apple Price (₹)"}

                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.mediumPrice}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      mediumPrice: event.target.value,
                    }))
                  }
                  placeholder="200"
                  required
                />
              </label>

              <label>
                {currentPriceType === "pomegranate-size"
                  ? "Large Pomegranate Price (₹)"
                  : "Large Apple Price (₹)"}

                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.largePrice}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      largePrice: event.target.value,
                    }))
                  }
                  placeholder="260"
                  required
                />
              </label>
            </>
          )}

          {/* PACK, BOX AND PIECE PRICES */}
          {(currentPriceType === "pack" ||
            currentPriceType === "box" ||
            currentPriceType === "piece") && (
            <label>
              Price per{" "}
              {currentPriceType === "pack"
                ? "pack"
                : currentPriceType === "box"
                  ? "box"
                  : "piece"} (₹)

              <input
                style={inputStyle}
                type="number"
                min="0"
                step="0.01"
                value={form.unitPrice}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    unitPrice: event.target.value,
                  }))
                }
                placeholder={
                  currentPriceType === "piece" ? "5" : "150"
                }
                required
              />
            </label>
          )}

          {/* WEIGHT-BASED PRICE */}
          {currentPriceType === "weight" && (
            <label>
              Price per kg (₹)

              <input
                style={inputStyle}
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={updateField}
                placeholder="120"
                required
              />
            </label>
          )}

          <label>
            Stock Quantity

            <input
              style={inputStyle}
              name="stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={updateField}
              placeholder="50"
              required
            />
          </label>

          {/* IMAGE UPLOAD WITH AUTOMATIC WEBP COMPRESSION */}
          <div style={{ gridColumn: "1 / -1" }}>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                fontSize: "14px",
              }}
            >
              Upload Product Image

              <input
                style={inputStyle}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageUpload}
                disabled={imageUploading || loading}
              />
            </label>

            <p
              style={{
                color: "#718078",
                fontSize: "12px",
                margin: "7px 0 0",
                lineHeight: 1.6,
              }}
            >
              Select a JPG, PNG or WebP image. It will automatically be
              resized to a maximum of 800 px and compressed to WebP
              before uploading. Maximum original file size: 15 MB.
            </p>

            {imageUploading && (
              <p
                style={{
                  color: "#176b43",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                Please wait. Compressing and uploading image...
              </p>
            )}
          </div>

          {/* MANUAL IMAGE URL OPTION */}
          <label style={{ gridColumn: "1 / -1" }}>
            Or enter Product Image URL

            <input
              style={inputStyle}
              name="image_url"
              type="url"
              value={form.image_url}
              onChange={updateField}
              placeholder="https://example.com/apple.jpg"
            />
          </label>

          {form.image_url && (
            <div style={{ gridColumn: "1 / -1" }}>
              <p
                style={{
                  color: "#176b43",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                Image preview
              </p>

              <img
                src={form.image_url}
                alt="Product preview"
                loading="lazy"
                decoding="async"
                style={{
                  width: "120px",
                  height: "100px",
                  objectFit: "cover",
                  borderRadius: "8px",
                  border: "1px solid #e5ebe6",
                }}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            </div>
          )}

          <label style={{ gridColumn: "1 / -1" }}>
            Description

            <textarea
              style={{ ...inputStyle, resize: "vertical" }}
              name="description"
              value={form.description}
              onChange={updateField}
              placeholder="Describe your product..."
              rows={3}
            />
          </label>

          <div
            style={{
              gridColumn: "1 / -1",
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="submit"
              style={buttonStyle}
              disabled={loading || imageUploading}
            >
              {imageUploading
                ? "Uploading Image..."
                : loading
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Product"
                    : "Add Product"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                style={{
                  ...buttonStyle,
                  background: "#e9efeb",
                  color: "#304c3b",
                }}
                onClick={resetForm}
                disabled={loading || imageUploading}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {message && (
          <p
            style={{
              color:
                message.toLowerCase().includes("failed") ||
                message.toLowerCase().includes("could not")
                  ? "#c03939"
                  : "#176b43",
              fontSize: "14px",
              overflowWrap: "anywhere",
            }}
          >
            {message}
          </p>
        )}
      </div>

      {/* PRODUCT LIST */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, fontSize: "20px" }}>
          Manage Products
        </h3>

        <p style={{ color: "#718078", fontSize: "13px" }}>
          {products.length} products in your store
        </p>

        {/* PRODUCT SEARCH */}
        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom: "15px",
          }}
        >
          <input
            style={{
              ...inputStyle,
              flex: "1 1 240px",
              marginTop: 0,
            }}
            type="search"
            placeholder="🔍 Search name, category or description..."
            value={searchProduct}
            onChange={(event) => setSearchProduct(event.target.value)}
          />

          {searchProduct && (
            <button
              type="button"
              style={{
                ...buttonStyle,
                background: "#e9efeb",
                color: "#304c3b",
              }}
              onClick={() => setSearchProduct("")}
            >
              Clear Search
            </button>
          )}
        </div>

        {productsLoading ? (
          <p style={{ color: "#718078" }}>Loading products...</p>
        ) : products.length === 0 ? (
          <p style={{ color: "#718078" }}>
            No products are loaded. Check your Supabase connection and refresh the dashboard.
          </p>
        ) : filteredProducts.length === 0 ? (
          <p style={{ color: "#718078" }}>
            No matching products found for "{searchProduct}". Try a different word or clear your search.
          </p>
        ) : (
          <p style={{ color: "#718078", fontSize: "13px" }}>
            Showing {filteredProducts.length} of {products.length} products.
          </p>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "15px",
          }}
        >
          {filteredProducts.map((product, index) => {
            const priceType = getAdminPriceType(product.name);
            const unitPrices = product.unit_prices || {};

            return (
              <div
                key={product.id}
                style={{
                  border: "1px solid #e5ebe6",
                  borderRadius: "12px",
                  overflow: "hidden",
                  background: "#ffffff",
                }}
              >
                <img
                  src={getProductImage(product)}
                  alt={product.name}
                  loading={index < 4 ? "eager" : "lazy"}
                  decoding="async"
                  fetchPriority={index === 0 ? "high" : "low"}
                  width="440"
                  height="290"
                  style={{
                    width: "100%",
                    height: "145px",
                    objectFit: "cover",
                    display: "block",
                  }}
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = fallbackImage;
                  }}
                />

                <div style={{ padding: "14px" }}>
                  <strong>{product.name}</strong>

                  <p
                    style={{
                      margin: "6px 0",
                      fontSize: "13px",
                      color: "#718078",
                    }}
                  >
                    {product.category}
                  </p>

                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: "5px",
                      lineHeight: 1.7,
                    }}
                  >
                    {priceType === "apple" ||
                    priceType === "pomegranate-size" ? (
                      <>
                        Small: ₹
                        {Number(
                          unitPrices.Small ?? product.price ?? 0
                        ).toFixed(2)}
                        <br />
                        Medium: ₹
                        {Number(
                          unitPrices.Medium ?? product.price ?? 0
                        ).toFixed(2)}
                        <br />
                        Large: ₹
                        {Number(
                          unitPrices.Large ?? product.price ?? 0
                        ).toFixed(2)}
                      </>
                    ) : priceType === "pack" ? (
                      `₹${Number(
                        unitPrices.pack ?? product.price ?? 0
                      ).toFixed(2)} / pack`
                    ) : priceType === "box" ? (
                      `₹${Number(
                        unitPrices.box ?? product.price ?? 0
                      ).toFixed(2)} / box`
                    ) : priceType === "piece" ? (
                      `₹${Number(
                        unitPrices.piece ?? product.price ?? 0
                      ).toFixed(2)} / piece`
                    ) : (
                      `₹${Number(product.price || 0).toFixed(2)} / kg`
                    )}
                  </div>

                  <p
                    style={{
                      fontSize: "13px",
                      color: "#718078",
                      margin: "5px 0 12px",
                    }}
                  >
                    Stock: {product.stock ?? 0}
                  </p>

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      style={{ ...buttonStyle, flex: 1 }}
                      onClick={() => startEditing(product)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      style={{
                        ...buttonStyle,
                        flex: 1,
                        background: "#fff0f0",
                        color: "#c03939",
                      }}
                      onClick={() => deleteProduct(product.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default AdminPanel;
