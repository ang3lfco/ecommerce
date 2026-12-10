import { mongooseConnect } from "@/lib/mongoose";
import { Product } from "@/models/Product";

export default async function handle(req, res){
    const ids = req.body.ids;
    if(!Array.isArray(ids)){
        return res.status(400).json({error: 'Ids must be an array'});
    }
    const validIds = ids.filter(id => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id));
    await mongooseConnect();
    res.json(await Product.find({_id: {$in: validIds}}));
}