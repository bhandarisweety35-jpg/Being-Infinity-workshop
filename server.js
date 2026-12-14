var express = require("express");
var app = express();
var port = process.env.PORT || 3000;
app.use(express.static("frontend"));
app.use(express.json());

var users =[{
    "id" : 1,
    "name" : "John Doe",
    "gender" : "Male",
    "image" : "john.png"
},
{
    "id" : 2,
    "name" : "Jane Doe",
    "gender" : "Female",
    "image" : "jane.png"
}]

var nextId = 3;
function findIndex(id){
  for(var i = 0; i < users.length; i++){
      if(users[i].id === id){
        return i;
      }
  }
    return -1;
}  
app.get("/api/users", function(req, res) {
  return res.status(200).json(users);
})


app.get("/api/users/randomuser", function(req, res) {
    if (users.length === 0) {
        return res.status(404).json({
            message: "No users available"
        });
    }

    var randomIndex = Math.floor(Math.random() * users.length);
    // worst case = 0.0000+100=0
    // best case= 0.99999+100=99
    // if length=100, then randomIndex=0 to 99
    return res.json(users[randomIndex]);
});



app.get("/api/users/:id", function(req, res) {  
  var id = Number(req.params.id); 
  var index = findIndex(id);
  if(index !== -1){
    return res.status(200).json(users[index]);
  }
  return res.status(404).json({message: "User not found"});
})

app.post("/api/users", function(req, res) {

  
  if(!req.body.name || !req.body.gender){
    return res.status(400).json({message: "Name and gender are required"});
  }

  var newUser = {
    "id" : nextId++,
    "name" : req.body.name,
    "gender" : req.body.gender,
    "image" : req.body.image
  };

  users.push(newUser);
  return res.status(201).json(
    {message: "User created successfully",
    "Created User": newUser}
  );

})

  
app.patch("/api/users/:id", function(req, res) {
  var id = Number(req.params.id);
  var index = findIndex(id);

  if (index === -1) {
    return res.status(404).json({message: "User not found"});
  }

  var updatedUser = users[index];

  if (req.body.name) {
    updatedUser.name = req.body.name;
  }

  if (req.body.gender) {
    updatedUser.gender = req.body.gender;
  }

  if (req.body.image) {
    updatedUser.image = req.body.image;
  }

  return res.status(200).json({
    message: "User updated successfully",
    "Updated User": users[index]
  });
});

app.delete("/api/users/:id", function(req, res) {
  var id = Number(req.params.id);
  var index = findIndex(id);

  if (index === -1) {
    return res.status(404).json({message: "User not found"});
  }

  users.splice(index, 1);
  return res.status(200).json({message: "User deleted successfully"});
});


app.listen(port, function() {
  console.log("Server is running on port: http://localhost:" +port);
});

