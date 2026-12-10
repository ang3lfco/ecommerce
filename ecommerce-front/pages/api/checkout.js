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
    if(!Array.isArray(cartProducts) || cartProducts.length === 0 || !cartProducts.every(id => typeof id == 'string' && idRegex.test(id))){
        return res.status(400).json({error: 'Invalid cart'});
    }
    
    await mongooseConnect();
    const productsIds = cartProducts;
    const uniqueIds = [...new Set(productsIds)];
    const productsInfos = await Product.find({_id:uniqueIds});

    let line_items = [];
    for(const productId of uniqueIds){
        const productInfo = productsInfos.find(p => p._id.toString() === productId);
        const quantity = productsIds.filter(id => id === productId)?.length || 0;
        if(quantity > 0 && productInfo){
            line_items.push({
                quantity,
                price_data: {
                    currency: 'USD',
                    product_data: {name: productInfo.title},
                    unit_amount: Math.round(productInfo.price * 100),
                }
            });
        }
    }

    if(line_items.length === 0){
        return res.status(400).json({error: 'No valid product'});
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