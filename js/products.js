// Supabase configuration
const SUPABASE_URL = 'https://pqpqedwtmpguulxumupu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxcHFlZHd0bXBndXVseHVtdXB1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2NDU3MjYsImV4cCI6MjA4NzIyMTcyNn0.d3crb1s7tPwew4TWxZlBjXUSaidtO4fIdLfHsF8r3Qo';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Cart management
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// DOM Elements
const productsContainer = document.getElementById('products-container');
const loadingElement = document.getElementById('loading');
const errorElement = document.getElementById('error-message');

// Update cart count display
function updateCartCount() {
    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
        cartCount.textContent = cart.length;
    }
}

// Load products from Supabase
async function loadProducts() {
    try {
        // Show loading
        loadingElement.style.display = 'block';
        errorElement.style.display = 'none';
        
        // First fetch all cinnamon products
        const { data: products, error: productsError } = await supabaseClient
            .from('cinnamon')
            .select('*')
            .order('id');
        
        if (productsError) throw productsError;
        
        // Then fetch all variants
        const { data: variants, error: variantsError } = await supabaseClient
            .from('cinnamon_variants')
            .select('*');
        
        if (variantsError) throw variantsError;
        
        // Combine products with their variants
        const productsWithVariants = products.map(product => {
            return {
                ...product,
                cinnamon_variants: variants.filter(v => v.cinnamon_id === product.id)
            };
        });
        
        // Hide loading
        loadingElement.style.display = 'none';
        
        // Render products
        console.log('Products with variants:', productsWithVariants);
        renderProducts(productsWithVariants);
        
    } catch (error) {
        console.error('Error loading products:', error);
        loadingElement.style.display = 'none';
        errorElement.style.display = 'block';
    }
}

// Render products to the DOM
function renderProducts(products) {
    if (!productsContainer) return;
    
    if (!products || products.length === 0) {
        productsContainer.innerHTML = '<p class="no-products">No products found.</p>';
        return;
    }
    
    productsContainer.innerHTML = products.map(product => {
        const variants = product.cinnamon_variants || [];
        
        // Handle case where no variants exist
        if (variants.length === 0) {
            return `
                <section class="product-card" data-product-id="${product.id}">
                    <img src="${product.image_url}" alt="${product.name}" loading="lazy">
                    <h2>${product.name}</h2>
                    <p class="price">Price not available</p>
                    <p class="description">${product.description}</p>
                    <p class="no-variants">No weight options available</p>
                    <a href="${product.wholesale_link}" class="wholesale-link">Buy Wholesale</a>
                </section>
            `;
        }
        
        const minPrice = Math.min(...variants.map(v => v.price));
        const maxPrice = Math.max(...variants.map(v => v.price));
        
        return `
            <section class="product-card" data-product-id="${product.id}">
                <img src="${product.image_url}" alt="${product.name}" loading="lazy">
                <h2>${product.name}</h2>
                <p class="price" id="price-display-${product.id}">$${minPrice.toFixed(2)} - $${maxPrice.toFixed(2)}</p>
                <p class="description">${product.description}</p>
                <select class="weight-select" data-product-id="${product.id}">
                    <option value="" disabled selected>Select Weight</option>
                    ${variants.map(v => `
                        <option value="${v.weight_grams}" data-price="${v.price}" data-weight="${v.weight_grams}">
                            ${v.display_weight} - $${v.price.toFixed(2)}
                        </option>
                    `).join('')}
                </select>
                <button class="add-to-cart" 
                        data-product-id="${product.id}"
                        data-name="${product.name}"
                        data-img="${product.image_url}"
                        disabled>
                    Add to Cart
                </button>
                <a href="${product.wholesale_link}" class="wholesale-link">Buy Wholesale</a>
            </section>
        `;
    }).join('');
    
    // Attach event listeners after rendering
    attachProductEventListeners();
}

// Attach event listeners to product elements
function attachProductEventListeners() {
    // Weight select change handlers
    document.querySelectorAll('.weight-select').forEach(select => {
        select.addEventListener('change', handleWeightChange);
    });
    
    // Add to cart button handlers
    document.querySelectorAll('.add-to-cart').forEach(button => {
        button.addEventListener('click', handleAddToCart);
    });
}

// Handle weight selection change
function handleWeightChange(event) {
    const select = event.target;
    const productId = select.dataset.productId;
    const selectedOption = select.options[select.selectedIndex];
    
    // Check if selectedOption has data-price
    if (!selectedOption.dataset.price) {
        console.error('No price data for selected option');
        return;
    }
    
    const price = parseFloat(selectedOption.dataset.price);
    const weight = selectedOption.value;
    
    // Update price display
    const priceDisplay = document.getElementById(`price-display-${productId}`);
    if (!priceDisplay) return;
    
    const originalPriceText = priceDisplay.textContent;
    priceDisplay.dataset.original = originalPriceText;
    
    let weightText = '';
    if (weight < 1000) {
        weightText = `${weight}g`;
    } else {
        weightText = `${weight / 1000}kg`;
    }
    priceDisplay.textContent = `$${price.toFixed(2)} / ${weightText}`;
    
    // Enable add to cart button
    const addButton = document.querySelector(`.add-to-cart[data-product-id="${productId}"]`);
    if (addButton) {
        addButton.disabled = false;
        addButton.dataset.price = price;
        addButton.dataset.weight = weight;
    }
}

// Handle add to cart click
function handleAddToCart(event) {
    const button = event.target;
    const productId = button.dataset.productId;
    const name = button.dataset.name;
    const price = parseFloat(button.dataset.price);
    const img = button.dataset.img;
    const weight = button.dataset.weight;
    
    // Validate that we have all required data
    if (!price || !weight) {
        alert('Please select a weight first');
        return;
    }
    
    // Reset price display
    const priceDisplay = document.getElementById(`price-display-${productId}`);
    if (priceDisplay && priceDisplay.dataset.original) {
        priceDisplay.textContent = priceDisplay.dataset.original;
    }
    
    // Add to cart
    cart.push({ 
        id: productId,
        name, 
        price, 
        img, 
        weight,
        quantity: 1 
    });
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    
    // Reset the weight select
    const weightSelect = document.querySelector(`.weight-select[data-product-id="${productId}"]`);
    if (weightSelect) {
        weightSelect.selectedIndex = 0;
    }
    
    // Update button text temporarily
    const originalText = button.textContent;
    button.textContent = "✓ Item added to cart";
    button.disabled = true;
    
    setTimeout(() => {
        button.textContent = originalText;
        // Don't re-enable if weight is still not selected
        if (weightSelect && weightSelect.selectedIndex === 0) {
            button.disabled = true;
        }
    }, 2000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    loadProducts();
});