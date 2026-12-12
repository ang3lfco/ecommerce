import multiparty from 'multiparty';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import fs from 'fs';
import mime from 'mime-types';
import { mongooseConnect } from '@/lib/mongoose';
import { isAdminRequest } from './auth/[...nextauth]';

const bucketName = 'ang3lfco-next-ecommerce';
const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxSize = 5 * 1024 * 1024;

export default async function handle(req, res){
    await mongooseConnect();
    await isAdminRequest(req, res);
    const form = new multiparty.Form();
    const {fields, files} = await new Promise((resolve, reject) => {
        form.parse(req, (err, fields, files) => {
            if(err) reject(err);
            resolve({fields, files});
            
        });
    });

    const client = new S3Client({
        region: 'us-east-2',
        credentials: {
            accessKeyId: process.env.S3_ACCESS_KEY,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
        },
    });
    if(!files.file?.length){
        return res.status(400).json({error: 'No files uploaded'});
    }
    for(const file of files.file){
        const type = mime.lookup(file.originalFilename);
        if(!allowedTypes.includes(type) || file.size > maxSize){
            return res.status(400).json({error: 'Invalid file type or size'});
        }
    }

    const links = [];
    for(const [i, file] of files.file.entries()){
        const type = mime.lookup(file.originalFilename);
        const newFilename = `${Date.now()}-${i}.${mime.extension(type)}`;
        await client.send(new PutObjectCommand({
            Bucket: bucketName,
            Key: newFilename,
            Body: fs.readFileSync(file.path),
            ACL: 'public-read',
            ContentType: type,
        }));
        links.push(`https://${bucketName}.s3.amazonaws.com/${newFilename}`);
    }
    return res.json({links});
}

export const config = {
    api: {bodyParser: false},
};