// Supabase configuration
const SUPABASE_URL = 'https://pqpqedwtmpguulxumupu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxcHFlZHd0bXBndXVseHVtdXB1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2NDU3MjYsImV4cCI6MjA4NzIyMTcyNn0.d3crb1s7tPwew4TWxZlBjXUSaidtO4fIdLfHsF8r3Qo';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);


// Check authentication on page load
/*
document.addEventListener('DOMContentLoaded', () => {
    // Check if auth.js is loaded and has checkAuthStatus function
    document.addEventListener('DOMContentLoaded', () => {
		  let authChecked = false;

		  supabaseClient.auth.onAuthStateChange((event, session) => {
			console.log('[AUTH]', event);

			// Prevent double execution
			if (authChecked) return;
			authChecked = true;

			// ❌ Not authenticated → login
			if (!session || !session.user) {
			  window.location.replace('login.html');
			  return;
			}

			// ✅ Authenticated → show UI
			document.body.style.display = 'block';
			console.log('Logged in as:', session.user.email);
		  });
		});
		
    
    // Load products after auth check
    loadProducts();
});
*/

// DOM Elements
const productsTableBody = document.getElementById('productsTableBody');
const loadingElement = document.getElementById('loading');
const errorElement = document.getElementById('error-message');
const productModal = document.getElementById('productModal');
const deleteModal = document.getElementById('deleteModal');
const productForm = document.getElementById('productForm');
const modalTitle = document.getElementById('modalTitle');

// Current product being edited/deleted
let currentProductId = null;
let currentVariants = [];

// Load products on page load
document.addEventListener('DOMContentLoaded', () => {
	document.addEventListener('DOMContentLoaded', () => {
		  let authChecked = false;

		  supabaseClient.auth.onAuthStateChange((event, session) => {
			console.log('[AUTH]', event);

			// Prevent double execution
			if (authChecked) return;
			authChecked = true;

			// ❌ Not authenticated → login
			if (!session || !session.user) {
			  window.location.replace('login.html');
			  return;
			}

			// ✅ Authenticated → show UI
			document.body.style.display = 'block';
			console.log('Logged in as:', session.user.email);
		  });
		});
    loadProducts();
    
    // Add event listeners
    document.getElementById('addProductBtn').addEventListener('click', () => openAddProductModal());
    productForm.addEventListener('submit', handleProductSubmit);
    document.getElementById('confirmDeleteBtn').addEventListener('click', handleDeleteProduct);
});

// Load all products with their variants
async function loadProducts() {
    try {
        loadingElement.style.display = 'block';
        errorElement.style.display = 'none';
        
        // Fetch products
        const { data: products, error: productsError } = await supabaseClient
            .from('cinnamon')
            .select('*')
            .order('id');
        
        if (productsError) throw productsError;
        
        // Fetch all variants
        const { data: variants, error: variantsError } = await supabaseClient
            .from('cinnamon_variants')
            .select('*');
        
        if (variantsError) throw variantsError;
        
        // Combine products with their variants
        const productsWithVariants = products.map(product => ({
            ...product,
            cinnamon_variants: variants.filter(v => v.cinnamon_id === product.id)
        }));
        
        renderProductsTable(productsWithVariants);
        
    } catch (error) {
        console.error('Error loading products:', error);
        errorElement.style.display = 'block';
    } finally {
        loadingElement.style.display = 'none';
    }
}

// Render products table
function renderProductsTable(products) {
    if (!productsTableBody) return;
    
    if (products.length === 0) {
        productsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-table">
                    No products found. Click "Add New Product" to create one.
                </td>
            </tr>
        `;
        return;
    }
    
    productsTableBody.innerHTML = products.map(product => {
        const variants = product.cinnamon_variants || [];
        const variantsCount = variants.length;
        const priceRange = variants.length > 0 
            ? `$${Math.min(...variants.map(v => v.price)).toFixed(2)} - $${Math.max(...variants.map(v => v.price)).toFixed(2)}`
            : 'No variants';
        
        return `
            <tr data-product-id="${product.id}">
                <td>
                    <img src="${product.image_url}" alt="${product.name}" class="product-thumbnail">
                </td>
                <td>${product.name}</td>
                <td><span class="category-badge">${product.category}</span></td>
                <td>
                    <div class="description-cell">
                        ${product.description.length > 50 
                            ? product.description.substring(0, 50) + '...' 
                            : product.description}
                    </div>
                </td>
                <td>
                    <div class="variants-info">
                        <span class="variants-count">${variantsCount} variant(s)</span>
                        <span class="price-range">${priceRange}</span>
                        <button class="btn-icon" onclick="showVariants(${product.id})" title="View Variants">
                            <i class="fas fa-list"></i>
                        </button>
                    </div>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon edit-btn" onclick="openEditProductModal(${product.id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon delete-btn" onclick="openDeleteModal(${product.id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Open modal for adding new product
function openAddProductModal() {
    currentProductId = null;
    currentVariants = [];
    modalTitle.textContent = 'Add New Product';
    productForm.reset();
    
    // Clear variants container
    const variantsContainer = document.getElementById('variantsContainer');
    variantsContainer.innerHTML = '';
    
    // Add one empty variant by default
    addVariantField();
    
    productModal.style.display = 'block';
}

// Open modal for editing product
async function openEditProductModal(productId) {
    try {
        loadingElement.style.display = 'block';
        
        // Fetch product details
        const { data: product, error: productError } = await supabaseClient
            .from('cinnamon')
            .select('*')
            .eq('id', productId)
            .single();
        
        if (productError) throw productError;
        
        // Fetch product variants
        const { data: variants, error: variantsError } = await supabaseClient
            .from('cinnamon_variants')
            .select('*')
            .eq('cinnamon_id', productId);
        
        if (variantsError) throw variantsError;
        
        currentProductId = productId;
        currentVariants = variants || [];
        modalTitle.textContent = 'Edit Product';
        
        // Fill form with product data
        document.getElementById('productId').value = product.id;
        document.getElementById('productName').value = product.name;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productDescription').value = product.description;
        document.getElementById('productImage').value = product.image_url;
        document.getElementById('wholesaleLink').value = product.wholesale_link || '/wholesale';
        
        // Render variants
        const variantsContainer = document.getElementById('variantsContainer');
        variantsContainer.innerHTML = '';
        
        if (variants.length === 0) {
            addVariantField();
        } else {
            variants.forEach(variant => {
                addVariantField(variant);
            });
        }
        
        productModal.style.display = 'block';
        
    } catch (error) {
        console.error('Error loading product details:', error);
        alert('Failed to load product details. Please try again.');
    } finally {
        loadingElement.style.display = 'none';
    }
}

// Add variant field to the form
function addVariantField(variantData = null) {
    const container = document.getElementById('variantsContainer');
    const variantId = Date.now() + Math.random(); // Unique ID for this field
    
    const variantHtml = `
        <div class="variant-row" data-variant-id="${variantId}" data-db-id="${variantData?.id || ''}">
            <div class="variant-fields">
                <div class="form-group">
                    <label>Weight (grams)</label>
                    <input type="number" class="variant-weight" value="${variantData?.weight_grams || ''}" min="1" required>
                </div>
                <div class="form-group">
                    <label>Price ($)</label>
                    <input type="number" class="variant-price" value="${variantData?.price || ''}" min="0" step="0.01" required>
                </div>
                <div class="form-group">
                    <label>Display Weight</label>
                    <input type="text" class="variant-display" value="${variantData?.display_weight || ''}" placeholder="e.g., 100g" required>
                </div>
                <button type="button" class="btn-icon remove-variant" onclick="removeVariantField(this)" title="Remove Variant">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', variantHtml);
}

// Remove variant field
function removeVariantField(button) {
    const variantRow = button.closest('.variant-row');
    if (document.querySelectorAll('.variant-row').length > 1) {
        variantRow.remove();
    } else {
        alert('You must have at least one variant.');
    }
}

// Handle product form submission
async function handleProductSubmit(event) {
    event.preventDefault();
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Saving...';
    
    try {
        // Get form data
        const productData = {
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            description: document.getElementById('productDescription').value,
            image_url: document.getElementById('productImage').value,
            wholesale_link: document.getElementById('wholesaleLink').value || '/wholesale'
        };
        
        // Collect variant data
        const variantRows = document.querySelectorAll('.variant-row');
        const variants = [];
        
        variantRows.forEach(row => {
            const weight = row.querySelector('.variant-weight').value;
            const price = row.querySelector('.variant-price').value;
            const display = row.querySelector('.variant-display').value;
            const dbId = row.dataset.dbId;
            
            if (weight && price && display) {
                variants.push({
                    id: dbId || null,
                    weight_grams: parseInt(weight),
                    price: parseFloat(price),
                    display_weight: display
                });
            }
        });
        
        if (variants.length === 0) {
            alert('Please add at least one variant.');
            return;
        }
        
        if (currentProductId) {
            // Update existing product
            await updateProduct(currentProductId, productData, variants);
        } else {
            // Create new product
            await createProduct(productData, variants);
        }
        
        closeModal();
        loadProducts();
        
    } catch (error) {
        console.error('Error saving product:', error);
        alert('Failed to save product. Please try again.');
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Save Product';
    }
}

// Create new product
async function createProduct(productData, variants) {
    // Insert product
    const { data: product, error: productError } = await supabaseClient
        .from('cinnamon')
        .insert([productData])
        .select();
    
    if (productError) throw productError;
    
    const productId = product[0].id;
    
    // Insert variants
    const variantsToInsert = variants.map(v => ({
        cinnamon_id: productId,
        weight_grams: v.weight_grams,
        price: v.price,
        display_weight: v.display_weight
    }));
    
    const { error: variantsError } = await supabaseClient
        .from('cinnamon_variants')
        .insert(variantsToInsert);
    
    if (variantsError) throw variantsError;
    
    alert('Product created successfully!');
}

// Update existing product
async function updateProduct(productId, productData, variants) {
    // Update product
    const { error: productError } = await supabaseClient
        .from('cinnamon')
        .update(productData)
        .eq('id', productId);
    
    if (productError) throw productError;
    
    // Handle variants - delete, update, insert as needed
    const existingVariants = variants.filter(v => v.id);
    const newVariants = variants.filter(v => !v.id);
    
    // Update existing variants
    for (const variant of existingVariants) {
        const { error } = await supabaseClient
            .from('cinnamon_variants')
            .update({
                weight_grams: variant.weight_grams,
                price: variant.price,
                display_weight: variant.display_weight
            })
            .eq('id', variant.id);
        
        if (error) throw error;
    }
    
    // Insert new variants
    if (newVariants.length > 0) {
        const variantsToInsert = newVariants.map(v => ({
            cinnamon_id: productId,
            weight_grams: v.weight_grams,
            price: v.price,
            display_weight: v.display_weight
        }));
        
        const { error } = await supabaseClient
            .from('cinnamon_variants')
            .insert(variantsToInsert);
        
        if (error) throw error;
    }
    
    alert('Product updated successfully!');
}

// Open delete confirmation modal
function openDeleteModal(productId) {
    currentProductId = productId;
    deleteModal.style.display = 'block';
}

// Handle product deletion
async function handleDeleteProduct() {
    if (!currentProductId) return;
    
    const deleteBtn = document.getElementById('confirmDeleteBtn');
    deleteBtn.disabled = true;
    deleteBtn.textContent = 'Deleting...';
    
    try {
        // Delete product (variants will be deleted automatically due to CASCADE)
        const { error } = await supabaseClient
            .from('cinnamon')
            .delete()
            .eq('id', currentProductId);
        
        if (error) throw error;
        
        closeDeleteModal();
        loadProducts();
        alert('Product deleted successfully!');
        
    } catch (error) {
        console.error('Error deleting product:', error);
        alert('Failed to delete product. Please try again.');
    } finally {
        deleteBtn.disabled = false;
        deleteBtn.textContent = 'Delete Product';
    }
}

// Show variants for a product
function showVariants(productId) {
    // This could be expanded to show a detailed variant list
    // For now, just open the edit modal
    openEditProductModal(productId);
}

// Close product modal
function closeModal() {
    productModal.style.display = 'none';
    productForm.reset();
    currentProductId = null;
    currentVariants = [];
}

// Close delete modal
function closeDeleteModal() {
    deleteModal.style.display = 'none';
    currentProductId = null;
}

// Close modals when clicking outside
window.onclick = function(event) {
    if (event.target === productModal) {
        closeModal();
    }
    if (event.target === deleteModal) {
        closeDeleteModal();
    }
}

// Logout function
document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (confirm('Are you sure you want to logout?')) {
        // Clear any session data if needed
        window.location.href = '/login.html';
    }
});