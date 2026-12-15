import Button from "@/components/Button";
import { CartContext } from "@/components/CartContext";
import Center from "@/components/Center";
import Header from "@/components/Header";
import CartIcon from "@/components/icons/CartIcon";
import ProductImages from "@/components/ProductImages";
import Title from "@/components/Title";
import WhiteBox from "@/components/WhiteBox";
import { mongooseConnect } from "@/lib/mongoose";
import { Product } from "@/models/Product";
import { useContext, useState } from "react";
import styled from "styled-components";

const ColWrapper = styled.div`
    display: grid;
    grid-template-columns: 1fr;
    @media screen and (min-width: 768px){
        grid-template-columns: .8fr 1.2fr;
    }
    gap: 40px;
    margin: 40px 0;
`;

const PriceRow = styled.div`
    display: flex;
    gap: 20px;
    align-items: center;
`;

const Price = styled.span`
    font-size: 1.4rem;
`;

const Options = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 15px;
    align-items: center;
`;

function OptionPicker({label, values, selected, onSelect}){
    if(!values?.length) return null;
    return(
        <Options>
            <strong>{label}:</strong>
            {values.map(value => (
                <Button key={value} type="button" black={1}
                    outline={selected === value ? undefined : 1}
                    onClick={() => onSelect(value)}>
                    {value}
                </Button>
            ))}
        </Options>
    );
}

export default function ProductPage({product}){
    const {addProduct} = useContext(CartContext);
    const [size, setSize] = useState('');
    const [color, setColor] = useState('');
    const missingOption = (product.sizes?.length > 0 && !size) || (product.colors?.length > 0 && !color);
    
    return(
        <>
        <Header/>
        <Center>
            <ColWrapper>
                <WhiteBox>
                    <ProductImages images={product.images}/>
                </WhiteBox>
                <div>
                    <Title>{product.title}</Title>
                    <p>{product.description}</p>
                    <OptionPicker label="Size" values={product.sizes} selected={size} onSelect={setSize}/>
                    <OptionPicker label="Color" values={product.colors} selected={color} onSelect={setColor}/>
                    <PriceRow>
                        <div>
                            <Price>${product.price}</Price>
                        </div>
                        <div>
                            <Button primary={1} disabled={missingOption} onClick={() => addProduct(product._id, size, color)}>
                                <CartIcon/>{missingOption ? 'Select options' : 'Add to cart'}
                            </Button>
                        </div>
                    </PriceRow>
                </div>
            </ColWrapper>
        </Center>
        </>
    );
}

export async function getServerSideProps(context){
    const {id} = context.query;
    if(!/^[a-f\d]{24}$/i.test(id)){
        return {notFound: true};
    }
    await mongooseConnect();
    const product = await Product.findById(id);
    if(!product){
        return {notFound: true};
    }
    return{
        props: {
            product: JSON.parse(JSON.stringify(product)),
        }
    }
}