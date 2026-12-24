package semicoloncolonel.mobilestream.patches.amazon.ads

import app.morphe.patcher.extensions.InstructionExtensions.addInstructions
import app.morphe.patcher.patch.bytecodePatch
import semicoloncolonel.mobilestream.patches.amazon.shared.Constants

private const val HELPER = "Lsemicoloncolonel/mobilestream/extension/shared/misc/FamilyShopping;"

private fun shoppingPatch(title: String, summary: String, entry: String) = bytecodePatch(
    name = title,
    description = summary,
) {
    category("Interface")
    compatibleWith(Constants.COMPATIBILITY)
    extendWith("extensions/extension.mpe")
    execute {
        listOf(PageCommitVisibleFingerprint, PageFinishedFingerprint).forEach {
            it.method.addInstructions(
                0,
                "invoke-static/range { p1 .. p1 }, $HELPER->$entry(Landroid/webkit/WebView;)V",
            )
        }
    }
}

@Suppress("unused")
val largeTextPatch = shoppingPatch(
    "Large text layout", "Stack search photos above three-line titles on narrow screens.", "layout"
)

@Suppress("unused")
val askDrewPatch = shoppingPatch(
    "Shopping assistant", "Share products and the selected cart by text. Set the recipient on first use.", "share"
)

@Suppress("unused")
val simpleShoppingPatch = shoppingPatch(
    "Simple browsing", "Simplify Home, product pages and search. Show selected options and larger photos.", "simple"
)
