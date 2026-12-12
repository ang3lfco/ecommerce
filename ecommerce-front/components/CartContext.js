import { createContext, useEffect, useState } from "react";

export const CartContext = createContext({});

export function CartContextProvider({children}){
    const ls = typeof window !== "undefined" ? window.localStorage : null;
    const [cartProducts, setCartProducts] = useState([]);
    const [loaded, setLoaded] = useState(false);
    
    useEffect(() => {
        try{
            const saved = ls?.getItem('cart');
            if(saved){
                setCartProducts(JSON.parse(saved));
            }
        }
        catch(e){}
        setLoaded(true);
    },[]);
    useEffect(() => {
        if(loaded){
            ls?.setItem('cart', JSON.stringify(cartProducts));
        }
    }, [cartProducts, loaded]);
    function addProduct(productId){
        setCartProducts(prev => [...prev, productId]);
    }
    function removeProduct(productId){
        setCartProducts(prev => {
            const pos = prev.indexOf(productId);
            if(pos !== -1){
                // return prev.filter((value, index) => index !== pos);
                return prev.filter((_, index) => index !== pos);
            }
            return prev;
        });
    }
    function clearCart(){
        setCartProducts([]);
    }
    return(
        <CartContext.Provider value={{cartProducts, setCartProducts, addProduct, removeProduct, clearCart}}>
            {children}
        </CartContext.Provider>
    );
}