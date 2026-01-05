const express = require("express");
const app = express();
const port = 3000;
const mySQL = require("mysql2");

app.use(express.json());

const connection = mySQL.createConnection({
  host: "127.0.0.1",
  database: "retail_store",
  user: "root",
  password: "root",
});

connection.connect((err) =>
  console.log(err ? `DB error ${err}` : "DB connected successfully")
);
// ===========================================================
// Products:
//----------
app.get("/products", (req, res) => {
  connection.query("select * from products", (err, result) => {
    if (err) {
      res.status(500).json({ message: `DB error: ${err}` });
    } else {
      res.status(200).json({ products: result });
    }
  });
});

// Add a column “Category” to the Products table.
app.put("/products/add-category", (req, res) => {
  const query = "ALTER TABLE Products ADD Category VARCHAR(255)";
  connection.query(query, (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ message: "Category column added successfully" });
    }
  });
});

// Remove the “Category” column from Products.
app.delete("/products/delete-category", (req, res) => {
  const query = "ALTER TABLE Products DROP COLUMN Category";
  connection.query(query, (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ message: "Category column removed successfully" });
    }
  });
});

// Add a NOT NULL constraint to ProductName.
app.put("/products/add-notNull", (req, res) => {
  const query =
    "ALTER TABLE Products MODIFY COLUMN ProductName varchar(100) NOT NULL";
  connection.query(query, (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ message: "NOT NULL constraint added to ProductName" });
    }
  });
});

// Insert the following three products, all provided by 'FreshFoods'
app.post("/products/add-data", (req, res) => {
  const getSupplierId = `SELECT SupplierID FROM Suppliers WHERE SupplierName = '${req.query.SupplierName}'`;
  connection.query(getSupplierId, (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (result.length === 0) {
      return res
        .status(404)
        .json({ error: `Supplier '${req.query.SupplierName}' not found` });
    }
    const query =
      "INSERT INTO products (ProductName, Price, StockQuantity, SupplierID) Values (?,?,?,?)";
    const supplierID = result[0].SupplierID;
    const { ProductName, Price, StockQuantity } = req.body;
    connection.execute(
      query,
      [ProductName, Price, StockQuantity, supplierID],
      (err) => {
        if (err) {
          res.status(500).json({ error: err.message });
        } else {
          res.json({ message: "Data inserted successfully" });
        }
      }
    );
  });
});

// Update the price of 'Bread' to 25.00.
app.put("/products/update-price", (req, res) => {
  const query = "UPDATE Products SET Price = ? WHERE ProductName = ?";
  connection.execute(
    query,
    [req.body.Price, req.query.ProductName],
    (err, result) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ message: "Updated Successfully" });
      }
    }
  );
});

// Delete the product 'Eggs'.
app.delete("/products/delete-product", (req, res) => {
  const query = "DELETE FROM Products WHERE ProductName = ?";
  connection.execute(query, [req.query.ProductName], (err, result) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ message: "Deleted Successfully" });
    }
  });
});

// Retrieve the total quantity sold for each product.
app.get("/products/total-quantity-sold", (req, res) => {
  const query = `SELECT p.ProductName, SUM(s.QuantitySold) AS TotalQuantitySold FROM Products p JOIN Sales s ON p.ProductID = s.ProductID GROUP BY p.ProductName`;
  connection.query(query, (err, result) => {
    if (err) {
      res.status(500).json({ message: `DB error: ${err}` });
    } else {
      res.status(200).json({ totalSoldPerProduct: result });
    }
  });
});

// Get the product with the highest stock.
app.get("/products/high-stock", (req, res) => {
  const query = `SELECT ProductName, StockQuantity FROM Products ORDER BY StockQuantity DESC LIMIT 1`;
  connection.query(query, (err, result) => {
    if (err) {
      res.status(500).json({ message: `DB error: ${err}` });
    } else {
      res.status(200).json({ highestStockProduct: result[0] });
    }
  });
});

// Show all products that have never been sold.
app.get("/products/never-sold", (req, res) => {
  const query = `SELECT p.ProductName FROM Products p LEFT JOIN Sales s ON p.ProductID = s.productID WHERE s.ProductID IS NULL`;
  connection.query(query, (err, result) => {
    if (err) {
      res.status(500).json({ message: `DB error: ${err}` });
    } else {
      res.status(200).json({ neverSoldProducts: result });
    }
  });
});

// ===========================================================
// sales:
//----------
app.get("/sales", (req, res) => {
  connection.query("select * from products", (err, result) => {
    if (err) {
      res.status(500).json({ message: `DB error: ${err}` });
    } else {
      res.status(200).json({ sales: result });
    }
  });
});

// Add a record for the sale of 2 units of 'Milk' made on '2025-05-20'.
app.post("/sales/add-data", (req, res) => {
  const getProductID = `SELECT ProductID FROM Products WHERE ProductName = ?`;
  connection.execute(getProductID, [req.query.ProductName], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (result.length === 0) {
      return res
        .status(404)
        .json({ error: `Product '${req.query.getProductID}' not found` });
    }

    const query =
      "INSERT INTO Sales (ProductID, QuantitySold, SaleDate) Values (?,?,?)";
    const productID = result[0].ProductID;
    const { QuantitySold, SaleDate } = req.body;
    connection.execute(query, [productID, QuantitySold, SaleDate], (err) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json({ message: "Data inserted successfully" });
      }
    });
  });
});

// Get all sales along with product name and sale date
app.get("/sales/with-product-info", (req, res) => {
  const query = `SELECT s.SaleID, p.ProductName, s.QuantitySold, s.SaleDate FROM Sales s JOIN Products p ON s.ProductID = p.ProductID`;
  connection.query(query, (err, result) => {
    if (err) {
      res.status(500).json({ message: `DB error: ${err}` });
    } else {
      res.status(200).json({ salesWithProductInfo: result });
    }
  });
});

// ===========================================================
// suppliers:
//----------
app.get("/suppliers", (req, res) => {
  connection.query("select * from products", (err, result) => {
    if (err) {
      res.status(500).json({ message: `DB error: ${err}` });
    } else {
      res.status(200).json({ suppliers: result });
    }
  });
});

// Change “ContactNumber” column in Suppliers to VARCHAR (15).
app.put("/suppliers/modify-contact", (req, res) => {
  const query = "ALTER TABLE Suppliers MODIFY COLUMN ContactNumber VARCHAR(15)";
  connection.query(query, (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ message: "ContactNumber column modified to VARCHAR(15)" });
    }
  });
});

// Add a supplier with the name 'FreshFoods' and contact number '01001234567'.
app.post("/suppliers/add-data", (req, res) => {
  const query =
    "INSERT INTO Suppliers (SupplierName, ContactNumber) Values (?,?)";
  const { SupplierName, ContactNumber } = req.body;
  connection.execute(query, [SupplierName, ContactNumber], (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json({ message: "Data inserted successfully" });
    }
  });
});

// Find suppliers with names starting with 'F'.
app.get("/suppliers/get-data-by-letter", (req, res) => {
  const letter = req.query.letter;
  const query = `SELECT * FROM Suppliers WHERE SupplierName LIKE ?`;
  connection.query(query, [letter + "%"], (err, result) => {
    if (err) {
      res.status(500).json({ message: `DB error: ${err}` });
    } else {
      res.status(200).json({ suppliers: result });
    }
  });
});

// ===========================================================

app.get("/db/create-store-manager", (req, res) => {
  const createUser = `
    CREATE USER IF NOT EXISTS 'store_manager'@'localhost'
    IDENTIFIED BY 'password123'
  `;
  const grantPrivileges = `
    GRANT SELECT, INSERT, UPDATE
    ON retail_store.*
    TO 'store_manager'@'localhost'
  `;

  connection.query(createUser, (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    connection.query(grantPrivileges, (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({
        message:
          "User 'store_manager' created and granted SELECT, INSERT, UPDATE permissions ✅",
      });
    });
  });
});

app.get("/db/revoke-update", (req, res) => {
  const revokeQuery = `
    REVOKE UPDATE
    ON retail_store.*
    FROM 'store_manager'@'localhost'
  `;

  connection.query(revokeQuery, (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({
      message: "UPDATE permission revoked from store_manager ✅",
    });
  });
});

app.get("/db/grant-delete-sales", (req, res) => {
  const grantDelete = `
    GRANT DELETE
    ON retail_store.Sales
    TO 'store_manager'@'localhost'
  `;

  connection.query(grantDelete, (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json({
      message:
        "DELETE permission granted to store_manager on Sales table only ✅",
    });
  });
});

// ===========================================================
// General:
//----------
app.use("{/*demo}", (req, res) => {
  res.status(404).json({ message: `404 url ${req.originalUrl} not found` });
});
app.listen(port, () => console.log(`Server is running on port: ${port}`));
