import { mongooseConnect } from "@/lib/mongoose";
import { Product } from "@/models/Product";
import mongoose from "mongoose";
import { isAdminRequest} from "./auth/[...nextauth]";

export default async function handle(req, res){
    const {method} = req;
    await isAdminRequest(req, res);
    await mongooseConnect();

    if(method === 'GET'){
        if(req.query?.id){
            res.json(await Product.findOne({_id:req.query.id}));
        }
        else{
            res.json(await Product.find());
        }
    }
    if(method === 'POST'){
        const {title, description, price, images, category, properties, sizes, colors} = req.body;
        const productDoc = await Product.create({title, description, price, images, category: category || undefined, properties, sizes, colors})
        res.json(productDoc);
    }
    if(method === 'PUT'){
        const {title, description, price, images, category, properties, sizes, colors, _id} = req.body;
        await Product.updateOne({_id}, {title, description, price, images, category: category || null, properties, sizes, colors});
        res.json(true);
    }
    if(method === 'DELETE'){
        if(req.query?.id){
            await Product.deleteOne({_id:req.query?.id});
            res.json(true);
        }
    }
}