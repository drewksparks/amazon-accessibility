package semicoloncolonel.mobilestream.extension.shared.misc;

public class ShoppingTextTest {
    public static void main(String[] args) {
        StringBuilder s = new StringBuilder("Cart");
        ShoppingText.append(s, 1, "B000000007", "Tea", "$12.99", "Flavor: Mint", "2");
        ShoppingText.append(s, 2, "B000000008", "Mug", "$9.50", "Color: White", "1");
        String expected = "Cart\n\n1. Tea\n$12.99\nFlavor: Mint\nQuantity: 2\nView on Amazon\nhttps://www.amazon.com/dp/B000000007"
            + "\n\n2. Mug\n$9.50\nColor: White\nQuantity: 1\nView on Amazon\nhttps://www.amazon.com/dp/B000000008";
        if (!s.toString().equals(expected)) throw new AssertionError(s);
        s.setLength(0);
        ShoppingText.append(s, 0, "B000000007", "Tea", "", "", "1");
        if (!s.toString().equals("\n\nTea\nPrice unavailable\nQuantity: 1\nView on Amazon\nhttps://www.amazon.com/dp/B000000007"))
            throw new AssertionError(s);
        s.setLength(0);
        ShoppingText.append(s, 0, "B000000004", "Sample", "$15", "Color: Blue, Number of Items: 2", "1");
        if (!s.toString().equals("\n\nSample\n$15\nColor: Blue\nNumber of Items: 2\nQuantity: 1\nView on Amazon\nhttps://www.amazon.com/dp/B000000004"))
            throw new AssertionError(s);
        try {
            ShoppingText.append(s, 0, "bad/link", "", "", "", "");
            throw new AssertionError();
        } catch (IllegalArgumentException expectedFailure) { }
        System.out.println("Individual and cart message formatting passed");
    }
}
