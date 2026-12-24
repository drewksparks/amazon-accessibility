package semicoloncolonel.mobilestream.extension.shared.misc;

final class ShoppingText {
    private ShoppingText() {}

    static void append(StringBuilder text, int position, String id, String name,
                       String price, String options, String qty) {
        if (!id.matches("[A-Z0-9]{10}") || !qty.matches("([1-9][0-9]{0,3})?")
                || !price.matches("(\\$[0-9,]+(\\.[0-9]{1,2})?)?")) throw new IllegalArgumentException();
        text.append("\n\n");
        if (position > 0) text.append(position).append(". ");
        text.append(name.isEmpty() ? "Amazon item " + id : name);
        text.append("\n").append(price.isEmpty() ? "Price unavailable" : price)
                .append(" | Qty ").append(qty.isEmpty() ? "unknown" : qty);
        if (!options.isEmpty()) text.append("\n").append(options);
        text.append("\nhttps://www.amazon.com/dp/").append(id);
    }
}
