import Button from "@/components/Button";
import { CartContext } from "@/components/CartContext";
import Center from "@/components/Center";
import Header from "@/components/Header";
import Input from "@/components/Input";
import Table from "@/components/Table";
import axios from "axios";
import { useContext, useEffect, useState } from "react";
import styled from "styled-components";

const ColumnsWrapper = styled.div`
    display: grid;
    grid-template-columns: 1fr;
    @media screen and (min-width: 768px){
        grid-template-columns: 1.2fr .8fr;
    }
    gap: 40px;
    margin-top: 40px;
`;

const ProductInfoCell = styled.td`
    padding: 10px 0;
    border-top: 1px solid rgba(0,0,0,.1);
`;

const ProductImageBox = styled.div`
    width: 70px;
    height: 100px;
    padding: 2px;
    border: 1px solid rgba(0, 0, 0, .1);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    img{
        max-width: 60px;
        max-height: 60px;
    }
    @media screen and (min-width: 768px){
        width: 100px;
        height: 100px;
        padding: 10px;
        img{
            max-width: 80px;
            max-height: 80px;
        }
    }
`;

const QuantityLavel = styled.span`
    padding: 0 15px;
    display: block;
    @media screen and (min-width: 768px){
        display: inline-block;
        padding: 0 10px;
    }
`;

const Box = styled.div`
    background-color: #fff;
    border-radius: 10px;
    padding: 30px;
`;

const CityHolder = styled.div`
    display: flex;
    gap: 5px;
`;

export default function CartPage(){
    const {cartProducts, loaded, addProduct, removeProduct, clearCart} = useContext(CartContext);
    const [products, setProducts] = useState([]);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [city, setCity] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [streetAddress, setStreetAddress] = useState('');
    const [country, setCountry] = useState('');
    const [isSuccess, setIsSuccess] = useState(false);
    
    useEffect(() => {
        if(cartProducts.length > 0){
            const ids = [...new Set(cartProducts.map(item => item.id))];
            axios.post('/api/cart', {ids}).then(response => {
                setProducts(response.data);
            });
        }
        else{
            setProducts([]);
        }
    }, [cartProducts]);

    useEffect(() => {
        if(loaded && window.location.href.includes('success')){
            setIsSuccess(true);
            clearCart();
        }
    }, [loaded]);

    // agrupa las unidades iguales en una fila
    const rows = Object.values(cartProducts.reduce((acc, {id, size, color}) => {
        const key = `${id}|${size}|${color}`;
        acc[key] ??= {key, id, size, color, quantity: 0};
        acc[key].quantity++;
        return acc;
    }, {}));

    async function goToPayment(){
        try{
            const response = await axios.post('/api/checkout', {
                name, email, city, postalCode, streetAddress, country, cartProducts
            });
            if(response.data.url){
                window.location = response.data.url;
            }
        }
        catch(e){
            alert('Could not start payment. Check your details and cart options.');
        }
    }

    let total = 0;
    for(const item of cartProducts){
        total += products.find(p => p._id === item.id)?.price || 0;
    }

    if(isSuccess){
        return(
            <>
                <Header/>
                <Center>
                    <ColumnsWrapper>
                        <Box>
                            <h1>Thanks for your order!</h1>
                            <p>We will email you when your order will be sent</p>
                        </Box>
                    </ColumnsWrapper>
                    
                </Center>
            </>
        );

    }

    return(
        <>
            <Header/>
            <Center>
                <ColumnsWrapper>
                    <Box>
                        <h2>Cart</h2>
                        {!cartProducts?.length && (
                            <div>Your cart is empty</div>
                        )}
                        <h2>Table</h2>
                        {products?.length > 0 && (
                            <Table>
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Quantity</th>
                                        <th>Price</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map(({key, id, size, color, quantity}) => {
                                        const product = products.find(p => p._id === id);
                                        if(!product) return null;
                                        return(
                                            <tr key={key}>
                                                <ProductInfoCell>
                                                    <ProductImageBox>
                                                        <img src={product.images[0]} alt=""/>
                                                    </ProductImageBox>
                                                    {product.title}
                                                    {size && <div>Size: {size}</div>}
                                                    {color && <div>Color: {color}</div>}
                                                </ProductInfoCell>
                                                <td>
                                                    <Button onClick={() => removeProduct(id, size, color)}>-</Button>
                                                    <QuantityLavel>{quantity}</QuantityLavel>
                                                    <Button onClick={() => addProduct(id, size, color)}>+</Button>
                                                </td>
                                                <td>${quantity * product.price}</td>
                                            </tr>
                                        );
                                    })}
                                    <tr>
                                        <td></td>
                                        <td>Total: </td>
                                        <td>${total}</td>
                                    </tr>
                                </tbody>
                            </Table>
                        )}
                    </Box>
                    {!!cartProducts?.length && (
                        <Box>
                            <h2>Order information</h2>
                                <Input type="text" placeholder="Name" value={name} name="name" onChange={ev => setName(ev.target.value)}/>
                                <Input type="text" placeholder="Email" value={email} name="email" onChange={ev => setEmail(ev.target.value)}/>
                                <CityHolder>
                                    <Input type="text" placeholder="City" value={city} name="city" onChange={ev => setCity(ev.target.value)}/>
                                    <Input type="text" placeholder="Postal code" value={postalCode} name="postalcode" onChange={ev => setPostalCode(ev.target.value)}/>
                                </CityHolder>
                                <Input type="text" placeholder="Street address" value={streetAddress} name="streetAddress" onChange={ev => setStreetAddress(ev.target.value)}/>
                                <Input type="text" placeholder="Country" value={country} name="country" onChange={ev => setCountry(ev.target.value)}/>
                                <Button black block onClick={goToPayment}>Continue to payment</Button>
                        </Box>
                    )}
                </ColumnsWrapper>
            </Center>
        </>
    );
}