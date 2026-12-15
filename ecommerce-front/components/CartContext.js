import { createContext, useEffect, useState } from "react";

export const CartContext = createContext({});

export function CartContextProvider({children}){
    const [cartProducts, setCartProducts] = useState([]);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        try{
            const saved = JSON.parse(window.localStorage.getItem('cart'));
            if(Array.isArray(saved)){
                setCartProducts(saved.filter(item => item?.id));
            }
        }
        catch(e){}
        setLoaded(true);
    },[]);

    useEffect(() => {
        if(loaded){
            window.localStorage.setItem('cart', JSON.stringify(cartProducts));
        }
    }, [cartProducts, loaded]);

    function addProduct(id, size='', color=''){
        setCartProducts(prev => [...prev, {id, size, color}]);
    }
    function removeProduct(id, size='', color=''){
        setCartProducts(prev => {
            const pos = prev.findIndex(i => i.id === id && i.size === size && i.color === color);
            return pos === -1 ? prev : prev.filter((_, index) => index !== pos);
        });
    }
    function clearCart(){
        setCartProducts([]);
    }

    return(
        <CartContext.Provider value={{cartProducts, loaded, setCartProducts, addProduct, removeProduct, clearCart}}>
            {children}
        </CartContext.Provider>
    );
}