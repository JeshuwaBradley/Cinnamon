// Product configuration (in USD, converted from LKR by dividing by 300)
const products = {
    "cinnamon powder": { buyingPrice: 8.33, sellingPrice: 41.66 },
    "alba": { buyingPrice: 21.66, sellingPrice: 46.66 },
    "c5": { buyingPrice: 16.66, sellingPrice: 47.90 },
    "c4": { buyingPrice: 16.00, sellingPrice: 41.66 },
    "spice tea": { buyingPrice: 21.66, sellingPrice: 25 }
};

const availableWeights = [100, 250, 500, 1000];
const PACKAGING_COST = 2;
const SUBSIDY_PERCENTAGE = 0.5;
const PHYTOSANITARY_CHARGE_GRAMS = 25;

// Shipping rates converted from LKR to USD
const BASE_SHIPPING_PRICE = 27;
const EXTRA_SHIPPING_PER_KG = 12.90;

// Calculate margins for all products and weights
function calculateAllMargins() {
    const margins = {};

    for (const [product, prices] of Object.entries(products)) {
        margins[product] = {};

        for (const weightGrams of availableWeights) {
            const weightKilos = weightGrams / 1000;
            const buyingCost = prices.buyingPrice * weightKilos;
            const packagingCost = PACKAGING_COST;
            const totalCost = buyingCost + packagingCost;
            const sellingPrice = prices.sellingPrice * weightKilos;
            const margin = sellingPrice - totalCost;

            margins[product][weightGrams] = {
                sellingPrice: sellingPrice,
                margin: margin,
                totalCost: totalCost,
                perGramPrice: prices.sellingPrice / 1000
            };
        }
    }

    return margins;
}

// Calculate original shipping cost based on weight (in USD)
function calculateOriginalShipping(weightGrams) {
    if (weightGrams === 0) return 0;
    if (weightGrams < 1000) return BASE_SHIPPING_PRICE;

    const extraUnits = Math.floor(weightGrams / 1000);
    return BASE_SHIPPING_PRICE + (extraUnits * EXTRA_SHIPPING_PER_KG);
}

// Calculate shipping for cart with subsidy and phytosanitary charges
function calculateShippingForCart(cartItems) {
    const margins = calculateAllMargins();
    let totalWeightGrams = 0;
    let totalMargin = 0;
    let totalSellingPrice = 0;
    let phytosanitaryCharges = 0;
    let uniqueProductTypes = new Set();
    let invalidItems = [];
    // Add this configuration near the top with other constants
    const MARGIN_CONTRIBUTION_CONFIG = {
        "cinnamon powder": true,   // Contributes to margin
        "alba": true,              // Contributes to margin
        "c5": true,                // Contributes to margin
        "c4": true,                // Contributes to margin
        "spice tea": false         // Does NOT contribute to margin
    };

    // Calculate totals for products
    for (const item of cartItems) {
        const weightGrams = Number(item.weightGrams);
        const quantity = item.quantity || 1;

        // Validate product and weight
        if (!products[item.productType]) {
            invalidItems.push(`Product "${item.productType}" not found`);
            continue;
        }

        if (!availableWeights.includes(weightGrams)) {
            invalidItems.push(`Weight ${weightGrams}g not available for ${item.productType}`);
            continue;
        }

        const productData = margins[item.productType][weightGrams];

        if (!productData) continue;

        // Add product type to set for phytosanitary charges
        uniqueProductTypes.add(item.productType);

        // Calculate actual shipped weight
        totalWeightGrams += weightGrams * quantity;

        // Add to totals
        // totalMargin += productData.margin * quantity;
        // Then in the calculateShippingForCart function, replace the hardcoded check with:
        if (MARGIN_CONTRIBUTION_CONFIG[item.productType]) {
            totalMargin += productData.margin * quantity;
        }
        totalSellingPrice += productData.sellingPrice * quantity;

    }

    // Add phytosanitary charges for each unique product type
    // for (const productType of uniqueProductTypes) {
    //     const productPrices = products[productType];
    //     const chargePerGram = productPrices.sellingPrice / 1000;
    //     const phytosanitaryCharge = chargePerGram * PHYTOSANITARY_CHARGE_GRAMS;
    //     phytosanitaryCharges += phytosanitaryCharge;

    //     // Add phytosanitary charge to total selling price
    //     totalSellingPrice += phytosanitaryCharge;
    // }

    // Return early if no valid items
    if (totalWeightGrams === 0 && phytosanitaryCharges === 0) {
        return {
            original: 0,
            reduced: 0,
            subsidy: 0,
            totalSellingPrice: 0,
            totalWeightGrams: 0,
            phytosanitaryCharges: 0,
            uniqueProductTypes: 0,
            invalidItems: invalidItems,
            valid: false
        };
    }

    // Calculate original shipping
    const originalShipping = calculateOriginalShipping(totalWeightGrams);
    console.log(margins)
    // Calculate subsidy (25% of total margin, capped at 80% of shipping)
    const maxSubsidy = totalMargin * SUBSIDY_PERCENTAGE;
    const maxAllowedSubsidy = originalShipping * 0.8;
    const subsidy = Math.min(maxSubsidy, maxAllowedSubsidy);

    // Calculate reduced shipping
    const reducedShipping = Math.max(originalShipping - subsidy, 0);
    // console.log({
    //     original: parseFloat(originalShipping.toFixed(2)),
    //     reduced: parseFloat(reducedShipping.toFixed(2)),
    //     subsidy: parseFloat(subsidy.toFixed(2)),
    //     totalSellingPrice: parseFloat(totalSellingPrice.toFixed(2)),
    //     totalWeightGrams: totalWeightGrams,
    //     phytosanitaryCharges: parseFloat(phytosanitaryCharges.toFixed(2)),
    //     uniqueProductTypes: uniqueProductTypes.size,
    //     marginUsedPercentage: SUBSIDY_PERCENTAGE * 100,
    //     invalidItems: invalidItems,
    //     valid: true
    // })
    return {
        original: parseFloat(originalShipping.toFixed(2)),
        reduced: parseFloat(reducedShipping.toFixed(2)),
        subsidy: parseFloat(subsidy.toFixed(2)),
        totalSellingPrice: parseFloat(totalSellingPrice.toFixed(2)),
        totalWeightGrams: totalWeightGrams,
        phytosanitaryCharges: parseFloat(phytosanitaryCharges.toFixed(2)),
        uniqueProductTypes: uniqueProductTypes.size,
        marginUsedPercentage: SUBSIDY_PERCENTAGE * 100,
        invalidItems: invalidItems,
        valid: true
    };
}

// ============ CART FUNCTIONS ============

function updateCartCount() {
    const cartCountEl = document.getElementById("cart-count");
    if (cartCountEl) {
        cartCountEl.textContent = cart.length;
    }
}

let cart = JSON.parse(localStorage.getItem('cart')) || [];
updateCartCount();

// Render Cart Items & Summary
function renderCart() {
    const cartItemsEl = document.getElementById("cart-items");
    const subtotalEl = document.getElementById("subtotal");
    const shippingContainer = document.getElementById('shipping-container');
    const shippingActualEl = document.getElementById('shipping-actual');
    const shippingOriginalEl = document.getElementById('shippingOriginal');
    const shippingReducedEl = document.getElementById('shippingReduced');
    const savings = document.getElementById('savings');
    const savingsEl = document.getElementById('savings-outer');
    const totalEl = document.getElementById("total");
    if (cartItemsEl) {
        cartItemsEl.innerHTML = "";
        let subtotal = 0;

        if (cart.length > 0) {
            // Convert cart items to format for shipping calculation
            const cartForShipping = cart.map(item => {
                // Extract product type from item name (you'll need to adjust this based on your actual data structure)
                let productType = "cinnamon powder"; // default
                if (item.name.includes("Ceylon Cinnamon - Alba") || item.name.includes("alba")) {
                    productType = "alba";
                } else if (item.name.includes("Ceylon Cinnamon - C5") || item.name.includes("c5")) {
                    productType = "c5";
                } else if (item.name.includes("Ceylon Cinnamon - C4") || item.name.includes("c4")) {
                    productType = "c4";
                } else if (item.name.includes("Ceylon Cinnamon Powder") || item.name.includes("cinnamon")) {
                    productType = "cinnamon powder";
                } else if (item.name.includes("Spice Tea") || item.name.includes('spice tea')) {
                    productType = "spice tea";
                }

                return {
                    productType: productType,
                    weightGrams: item.weight,
                    quantity: item.quantity || 1
                };
            });

            // Calculate shipping with phytosanitary charges
            const shippingResult = calculateShippingForCart(cartForShipping);

            // Calculate subtotal from cart items
            cart.forEach((item, index) => {
                const quantity = item.quantity || 1;
				subtotal += item.price * quantity;

                let weight = '';
                if (item.weight < 1000) {
                    weight = `${item.weight}g`;
                } else {
                    weight = `${item.weight / 1000}kg`;
                }

                const itemEl = document.createElement("div");
                itemEl.classList.add("cart-item");
                itemEl.innerHTML = `
                    <img src="${item.img}" alt="${item.name}">
                    <div class="cart-item-details">
                        <h4>${item.name} (${weight})</h4>
                        <p>$${item.price}</p>
                    </div>
                    <div class="cart-item-actions">
                        <button onclick="removeItem(${index})">Remove</button>
                    </div>
                `;
                cartItemsEl.appendChild(itemEl);
            });
            const shippingOriginal = shippingResult.original;
            const shippingReduced = shippingResult.reduced;
            const total = subtotal + shippingReduced + shippingResult.phytosanitaryCharges;

            subtotalEl.textContent = subtotal.toFixed(2);

            // Check if there's any savings
            const hasSavings = shippingResult.subsidy > 0.01;

            if (hasSavings) {
                // Show strike-through original price and reduced price
                shippingActualEl.style.display = 'none';
                shippingOriginalEl.style.display = 'inline';
                shippingReducedEl.style.display = 'inline';
                savingsEl.style.display = 'block';

                // Update prices
                shippingOriginalEl.querySelector('.original-value').textContent = shippingOriginal.toFixed(2);
                shippingReducedEl.querySelector('.reduced-value').textContent = shippingReduced.toFixed(2);
                savings.textContent = shippingResult.subsidy.toFixed(2);
            } else {
                // Show only the actual shipping price (no strike-through)
                shippingActualEl.style.display = 'inline';
                shippingOriginalEl.style.display = 'none';
                shippingReducedEl.style.display = 'none';
                savingsEl.style.display = 'none';

                // Set the actual shipping price
                shippingActualEl.textContent = shippingReduced.toFixed(2); // or shippingOriginal.toFixed(2) if they're the same
            }

            totalEl.textContent = total.toFixed(2);

            // Store shipping result for checkout
            localStorage.setItem('shippingCalculation', JSON.stringify(shippingResult));
            1
        } else {
            // Cart is empty
            const emptyEl = document.createElement("div");
            emptyEl.classList.add("cart-empty");
            emptyEl.innerHTML = `
                <p>Your cart is currently empty.</p>
                <a href="/products.html" class="btn-continue">Continue Shopping</a>
            `;
            cartItemsEl.appendChild(emptyEl);

            // Reset totals
            subtotalEl.textContent = "0.00";
            //shippingEl.textContent = "0.00";
            //shippingNew.textContent = "0.00";
			shippingActualEl.textContent = "0.00";
			shippingOriginalEl.style.display = "none";
			shippingReducedEl.style.display = "none";
			savingsEl.style.display = "none";
            totalEl.textContent = "0.00";
        }
    }
    updateCartCount();
}

// Remove item
function removeItem(index) {
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    renderCart();
}

// Netlify Form: inject cart data before submit
//const checkoutForm = document.getElementById("checkout-form");
//if (checkoutForm) {
//    checkoutForm.addEventListener("submit", function (e) {
//        const cartDataInput = document.getElementById("cart-data");
//        const shippingCalculation = JSON.parse(localStorage.getItem('shippingCalculation') || '{}');
//
//        // Prepare cart data for submission
//        const cartData = {
//            items: cart.map(item => `${item.name} - ${item.weight}g - $${item.price}`),
//            subtotal: document.getElementById("subtotal").textContent,
//            shipping: shippingCalculation.reduced || shippingCalculation.original || 0,
//            phytosanitary: shippingCalculation.phytosanitaryCharges || 0,
//            total: document.getElementById("total").textContent,
//            shippingDetails: shippingCalculation
//        };
//
//        cartDataInput.value = JSON.stringify(cartData);
//		console.log(cartData);
//        localStorage.removeItem('cart');
//        localStorage.removeItem('shippingCalculation');
//        updateCartCount();
//    });
//}

// ================= PAYHERE CHECKOUT =================

if (typeof payhere !== "undefined") {
	
    payhere.onCompleted = function onCompleted(orderId) {
        console.log("Payment completed. OrderID:", orderId);

        localStorage.removeItem("cart");
        localStorage.removeItem("shippingCalculation");
        updateCartCount();

        window.location.href = "/success.html";
    };

    payhere.onDismissed = function onDismissed() {
        console.log("Payment dismissed");
        alert("Payment was cancelled.");
    };

    payhere.onError = function onError(error) {
        console.error("PayHere error:", error);
        alert("Something went wrong while processing the payment.");
    };
}

const checkoutForm = document.getElementById("checkout-form");

if (checkoutForm) {
    checkoutForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const cart = JSON.parse(localStorage.getItem("cart")) || [];
        const shippingCalculation = JSON.parse(localStorage.getItem("shippingCalculation") || "{}");

        if (!cart.length) {
            alert("Your cart is empty.");
            return;
        }

        const fullName = document.getElementById("full_name").value.trim();
        const email = document.getElementById("email").value.trim();
        const mobile = document.getElementById("mobile").value.trim();
        const address = document.getElementById("address").value.trim();
        const city = document.getElementById("city").value.trim();
        const country = document.getElementById("country").value.trim();
        const notes = document.getElementById("notes").value.trim();

        const nameParts = fullName.split(" ");
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || "-";

        const payload = {
            cart: cart,
            customer: {
                first_name: firstName,
                last_name: lastName,
                email: email,
                phone: mobile,
                address: address,
                city: city,
                country: country
            },
            notes: notes,
            shippingCalculation: shippingCalculation.reduced
        };
		console.log(payload);

        try {
            const response = await fetch("/.netlify/functions/create-payhere-payment", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                console.error("Payment init failed:", data);
                alert(data.error || "Unable to start payment.");
                return;
            }

            console.log("Payment object:", data.payment);
            payhere.startPayment(data.payment);
        } catch (error) {
            console.error("Checkout error:", error);
            alert("Could not connect to payment service.");
        }
    });
}

// Initialize cart rendering
if (document.getElementById("cart-items")) {
    renderCart();
}