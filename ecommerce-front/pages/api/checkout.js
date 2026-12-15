import { mongooseConnect } from "@/lib/mongoose";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
const stripe = require('stripe')(process.env.STRIPE_SK);

export default async function handler(req, res){
    if(req.method !== 'POST'){
        res.json('should be a POST request');
        return;
    }
    
    const {name, email, city, postalCode, streetAddress, country, cartProducts} = req.body;

    const idRegex = /^[a-f\d]{24}$/i;
    const fields = [name, email, city, postalCode, streetAddress, country];
    if(!fields.every(v => typeof v === 'string' && v.trim())){
        return res.status(400).json('missing required fields');
    }
    const isValidItem = item => typeof item?.id === 'string' && idRegex.test(item.id)
        && typeof item.size === 'string' && typeof item.color === 'string';
    if(!Array.isArray(cartProducts) || cartProducts.length === 0 || !cartProducts.every(isValidItem)){
        return res.status(400).json({error: 'Invalid cart'});
    }

    await mongooseConnect();
    const productsInfos = await Product.find({_id: {$in: cartProducts.map(i => i.id)}});

    const groups = new Map();
    for(const {id, size, color} of cartProducts){
        const key = JSON.stringify([id, size, color]);
        const group = groups.get(key) || {id, size, color, quantity: 0};
        group.quantity++;
        groups.set(key, group);
    }

    const isValidOption = (selected, available = []) =>
        available.length ? available.includes(selected) : selected === '';

    const line_items = [];
    for(const {id, size, color, quantity} of groups.values()){
        const product = productsInfos.find(p => p._id.toString() === id);
        if(!product || !isValidOption(size, product.sizes) || !isValidOption(color, product.colors)){
            return res.status(400).json({error: 'Product or option not available'});
        }
        const options = [size && `Size: ${size}`, color && `Color: ${color}`].filter(Boolean).join(', ');
        line_items.push({
            quantity,
            price_data: {
                currency: 'USD',
                product_data: {name: options ? `${product.title} (${options})` : product.title},
                unit_amount: Math.round(product.price * 100),
            }
        });
    }

    const orderDoc = await Order.create({
        line_items, name, email, city, postalCode, streetAddress, country, paid:false,
    });

    try{
        const session = await stripe.checkout.sessions.create({
            line_items,
            mode: 'payment',
            customer_email: email,
            success_url: process.env.PUBLIC_URL+'/cart?success=1',
            cancel_url: process.env.PUBLIC_URL+'/cart?canceled=1',
            metadata: {
                orderId:orderDoc._id.toString(), 
                test:'ok'
            },
        });
        return res.json({url:session.url,});
    }
    catch(err){
        await Order.findByIdAndDelete(orderDoc._id);
        return res.status(500).json({error: 'Stripe checkout session creation failed'});
    }
}